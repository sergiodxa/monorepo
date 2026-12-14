/**
 * Parses the marker segments that describe a JPEG before and between its scans: the `SOFn`
 * frame header, quantization (`DQT`) and Huffman (`DHT`) tables, the restart interval (`DRI`)
 * and each `SOS` scan header. Every length is checked, so a forged segment fails as a value.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { checkMaxPixels } from "@sdxc/image";
import { isFailure, success } from "@sdxc/result";

import type { HuffmanTable } from "./huffman.js";

import { fail } from "./error.js";
import { buildDecodeTable } from "./huffman.js";
import { ZIGZAG } from "./tables.js";

/** The largest image `decode` ever allocates, whatever the caller's `maxPixels`: a 1 GiB RGBA buffer. */
export const MAX_PIXELS = 2 ** 28;

/** Frame types this package decodes: baseline, extended sequential and progressive Huffman. */
const SUPPORTED_FRAMES = new Set([0xc0, 0xc1, 0xc2]);

/** Why each other `SOFn` marker is refused, by marker code. */
const UNSUPPORTED_FRAMES: Record<number, string> = {
	0xc3: "lossless JPEG (SOF3)",
	0xc5: "hierarchical JPEG (SOF5)",
	0xc6: "hierarchical progressive JPEG (SOF6)",
	0xc7: "hierarchical lossless JPEG (SOF7)",
	0xc9: "arithmetic coding (SOF9)",
	0xca: "arithmetic progressive coding (SOF10)",
	0xcb: "arithmetic lossless coding (SOF11)",
	0xcd: "hierarchical arithmetic coding (SOF13)",
	0xce: "hierarchical arithmetic progressive coding (SOF14)",
	0xcf: "hierarchical arithmetic lossless coding (SOF15)",
};

/** One color component of the frame and the coefficients its scans fill in. */
export interface Component {
	id: number;
	horizontal: number;
	vertical: number;
	quantizationIndex: number;
	/** Samples across at the component's own resolution. */
	width: number;
	/** Samples down at the component's own resolution. */
	height: number;
	/** Blocks across, padded to whole MCUs. */
	blocksPerLine: number;
	/** Blocks down, padded to whole MCUs. */
	blocksPerColumn: number;
	/**
	 * 64 coefficients per block in natural order, allocated by {@link allocateCoefficients}
	 * for a frame decoded scan by scan; empty while blocks are decoded straight to samples.
	 */
	coefficients: Int16Array;
	/** The table in effect at the component's first scan, as libjpeg latches it. */
	quantization: Uint16Array | undefined;
	/** The running DC prediction, reset at each scan and restart. */
	prediction: number;
}

/** The `SOFn` header with its components allocated. */
export interface Frame {
	progressive: boolean;
	width: number;
	height: number;
	components: Component[];
	maxHorizontal: number;
	maxVertical: number;
	mcusPerLine: number;
	mcusPerColumn: number;
}

/** The tables `DQT` and `DHT` define, by destination slot 0–3. */
export interface Tables {
	quantization: Array<Uint16Array | undefined>;
	dc: Array<HuffmanTable | undefined>;
	ac: Array<HuffmanTable | undefined>;
}

/** A component as one scan codes it, with the tables the scan header assigns. */
export interface ScanComponent {
	component: Component;
	dc: HuffmanTable;
	ac: HuffmanTable;
}

/** The `SOS` header: which components, which coefficients and which bit positions. */
export interface Scan {
	components: ScanComponent[];
	spectralStart: number;
	spectralEnd: number;
	approximationHigh: number;
	approximationLow: number;
}

/** A table that matches no code, standing in where a scan reads no symbols. */
const NO_TABLE: HuffmanTable = {
	lookup: new Int32Array(512),
	fast: new Int32Array(512),
	maxCode: new Int32Array(18).fill(-1),
	offset: new Int32Array(18),
	values: new Uint8Array(256),
};

/** The coefficients of a component no scan has needed whole yet. */
const EMPTY_COEFFICIENTS = new Int16Array(0);

/** Gives every component of `frame` zeroed coefficients for all its blocks, once. */
export function allocateCoefficients(frame: Frame): void {
	for (let component of frame.components) {
		if (component.coefficients.length > 0) continue;
		component.coefficients = new Int16Array(
			component.blocksPerLine * component.blocksPerColumn * 64,
		);
	}
}

/** Empty table slots for a new decode. */
export function createTables(): Tables {
	return { quantization: [], dc: [], ac: [] };
}

/** Whether `marker` is a start-of-frame marker of any kind. */
export function isFrameMarker(marker: number): boolean {
	return SUPPORTED_FRAMES.has(marker) || marker in UNSUPPORTED_FRAMES;
}

/** The frame header facts `probe` reports, without allocating coefficients. */
export interface FrameHeader {
	width: number;
	height: number;
	componentCount: number;
}

/** Reads the dimensions and component count from a `SOFn` payload. */
export function readFrameHeader(segment: Uint8Array): Result<FrameHeader, ImageError> {
	if (segment.length < 6) return fail("corrupt", "The SOF segment is too short");
	let height = ((segment[1] ?? 0) << 8) | (segment[2] ?? 0);
	let width = ((segment[3] ?? 0) << 8) | (segment[4] ?? 0);
	let componentCount = segment[5] ?? 0;
	if (width === 0) return fail("corrupt", "The SOF segment declares a width of 0");
	if (height === 0) return fail("unsupported", "A height defined by a DNL marker");
	return success({ width, height, componentCount });
}

/** Refuses the frame types and precisions `decode` does not read, naming the feature. */
export function parseFrameType(marker: number, segment: Uint8Array): Result<null, ImageError> {
	let unsupported = UNSUPPORTED_FRAMES[marker];
	if (unsupported) return fail("unsupported", `The file uses ${unsupported}`);
	if (segment[0] !== 8)
		return fail("unsupported", `${segment[0]}-bit samples; only 8-bit JPEG is read`);
	return success(null);
}

/**
 * Parses a `SOFn` payload into a frame with zeroed coefficients for every component; a frame
 * larger than `maxPixels` fails with `"unsupported"` before any coefficient is allocated.
 */
export function parseFrame(
	marker: number,
	segment: Uint8Array,
	maxPixels: number,
): Result<Frame, ImageError> {
	let header = readFrameHeader(segment);
	if (header.status === "failure") return header;
	let type = parseFrameType(marker, segment);
	if (type.status === "failure") return type;
	let { width, height, componentCount } = header.data;
	if (componentCount !== 1 && componentCount !== 3 && componentCount !== 4) {
		return fail("unsupported", `A frame with ${componentCount} components`);
	}
	if (segment.length < 6 + componentCount * 3)
		return fail("corrupt", "The SOF segment is too short");
	let fits = checkMaxPixels("jpeg", width, height, maxPixels);
	if (isFailure(fits)) return fits;
	if (width * height > MAX_PIXELS)
		return fail("unsupported", `A ${width}×${height} image exceeds 2^28 pixels`);
	let components = readComponents(segment, componentCount);
	if (components.status === "failure") return components;
	return success(layOut(marker === 0xc2, width, height, components.data));
}

/** The sampling description of each component, validated. */
function readComponents(
	segment: Uint8Array,
	count: number,
): Result<
	Array<Pick<Component, "id" | "horizontal" | "vertical" | "quantizationIndex">>,
	ImageError
> {
	let components = [];
	for (let index = 0; index < count; index++) {
		let at = 6 + index * 3;
		let sampling = segment[at + 1] ?? 0;
		let horizontal = sampling >> 4;
		let vertical = sampling & 15;
		let quantizationIndex = segment[at + 2] ?? 0;
		if (horizontal < 1 || horizontal > 4 || vertical < 1 || vertical > 4) {
			return fail("corrupt", `Component ${index} has sampling factors ${horizontal}×${vertical}`);
		}
		if (quantizationIndex > 3)
			return fail("corrupt", `Component ${index} uses quantization table ${quantizationIndex}`);
		components.push({ id: segment[at] ?? 0, horizontal, vertical, quantizationIndex });
	}
	let maxHorizontal = Math.max(...components.map((component) => component.horizontal));
	let maxVertical = Math.max(...components.map((component) => component.vertical));
	let fractional = components.some(
		(component) =>
			maxHorizontal % component.horizontal !== 0 || maxVertical % component.vertical !== 0,
	);
	if (fractional)
		return fail("unsupported", "Sampling factors that do not divide the largest evenly");
	return success(components);
}

/** Sizes the MCU grid and allocates each component's coefficients. */
function layOut(
	progressive: boolean,
	width: number,
	height: number,
	sampling: Array<Pick<Component, "id" | "horizontal" | "vertical" | "quantizationIndex">>,
): Frame {
	let single = sampling.length === 1;
	let maxHorizontal = single ? 1 : Math.max(...sampling.map((component) => component.horizontal));
	let maxVertical = single ? 1 : Math.max(...sampling.map((component) => component.vertical));
	let mcusPerLine = Math.ceil(width / (8 * maxHorizontal));
	let mcusPerColumn = Math.ceil(height / (8 * maxVertical));
	let components = sampling.map((component): Component => {
		let horizontal = single ? 1 : component.horizontal;
		let vertical = single ? 1 : component.vertical;
		let blocksPerLine = mcusPerLine * horizontal;
		let blocksPerColumn = mcusPerColumn * vertical;
		return {
			...component,
			horizontal,
			vertical,
			width: Math.ceil((width * horizontal) / maxHorizontal),
			height: Math.ceil((height * vertical) / maxVertical),
			blocksPerLine,
			blocksPerColumn,
			coefficients: EMPTY_COEFFICIENTS,
			quantization: undefined,
			prediction: 0,
		};
	});
	return {
		progressive,
		width,
		height,
		components,
		maxHorizontal,
		maxVertical,
		mcusPerLine,
		mcusPerColumn,
	};
}

/** Stores each table of a `DQT` payload in natural order. */
export function parseQuantization(segment: Uint8Array, tables: Tables): Result<null, ImageError> {
	let at = 0;
	while (at < segment.length) {
		let precision = (segment[at] ?? 0) >> 4;
		let slot = (segment[at] ?? 0) & 15;
		let size = precision === 0 ? 64 : 128;
		if (precision > 1 || slot > 3)
			return fail("corrupt", `DQT declares table ${slot} at precision ${precision}`);
		if (at + 1 + size > segment.length) return fail("corrupt", "The DQT segment is too short");
		let table = new Uint16Array(64);
		for (let index = 0; index < 64; index++) {
			let value =
				precision === 0
					? (segment[at + 1 + index] ?? 0)
					: ((segment[at + 1 + index * 2] ?? 0) << 8) | (segment[at + 2 + index * 2] ?? 0);
			table[ZIGZAG[index] ?? 0] = value;
		}
		tables.quantization[slot] = table;
		at += 1 + size;
	}
	return success(null);
}

/** Builds each table of a `DHT` payload into its DC or AC slot; DC difference sizes stop at 15. */
export function parseHuffman(segment: Uint8Array, tables: Tables): Result<null, ImageError> {
	let at = 0;
	while (at < segment.length) {
		let kind = (segment[at] ?? 0) >> 4;
		let slot = (segment[at] ?? 0) & 15;
		if (kind > 1 || slot > 3)
			return fail("corrupt", `DHT declares table class ${kind}, slot ${slot}`);
		if (at + 17 > segment.length) return fail("corrupt", "The DHT segment is too short");
		let counts = segment.subarray(at + 1, at + 17);
		let total = counts.reduce((sum, count) => sum + count, 0);
		if (total > 256 || at + 17 + total > segment.length)
			return fail("corrupt", "The DHT segment is too short");
		let values = segment.subarray(at + 17, at + 17 + total);
		if (kind === 0 && values.some((size) => size > 15))
			return fail("corrupt", `DHT DC table ${slot} holds a difference size above 15`);
		let table = buildDecodeTable({ counts, values }, kind === 1);
		if (!table)
			return fail("corrupt", `DHT table ${slot} assigns more codes than its lengths hold`);
		(kind === 0 ? tables.dc : tables.ac)[slot] = table;
		at += 17 + total;
	}
	return success(null);
}

/** Parses an `SOS` payload, resolving each component and the tables it reads. */
export function parseScan(
	segment: Uint8Array,
	frame: Frame,
	tables: Tables,
): Result<Scan, ImageError> {
	let count = segment[0] ?? 0;
	if (count < 1 || count > 4 || segment.length < 4 + count * 2)
		return fail("corrupt", "The SOS header is malformed");
	let at = 1 + count * 2;
	let scan: Scan = {
		components: [],
		spectralStart: frame.progressive ? (segment[at] ?? 0) : 0,
		spectralEnd: frame.progressive ? (segment[at + 1] ?? 0) : 63,
		approximationHigh: frame.progressive ? (segment[at + 2] ?? 0) >> 4 : 0,
		approximationLow: frame.progressive ? (segment[at + 2] ?? 0) & 15 : 0,
	};
	let invalid = frame.progressive ? checkProgression(scan, count) : undefined;
	if (invalid) return fail("corrupt", invalid);
	for (let index = 0; index < count; index++) {
		let selector = segment[1 + index * 2] ?? 0;
		let slots = segment[2 + index * 2] ?? 0;
		let resolved = resolveComponent(frame, tables, scan, selector, slots);
		if (resolved.status === "failure") return resolved;
		scan.components.push(resolved.data);
	}
	let blocks = scan.components.reduce(
		(sum, { component }) => sum + component.horizontal * component.vertical,
		0,
	);
	if (count > 1 && blocks > 10)
		return fail("corrupt", `An MCU of ${blocks} blocks exceeds the limit of 10`);
	return success(scan);
}

/** Why a progressive scan's spectral and approximation fields are invalid, if they are. */
function checkProgression(scan: Scan, count: number): string | undefined {
	let {
		spectralStart: start,
		spectralEnd: end,
		approximationHigh: high,
		approximationLow: low,
	} = scan;
	if (start > end || end > 63) return `Spectral selection ${start}–${end} is invalid`;
	if (start === 0 && end !== 0) return "A progressive scan mixes DC and AC coefficients";
	if (start > 0 && count !== 1) return "A progressive AC scan codes more than one component";
	if (low > 13 || (high !== 0 && low !== high - 1))
		return `Successive approximation ${high}/${low} is invalid`;
	return undefined;
}

/** The frame component `selector` names, with the Huffman tables the scan reads for it. */
function resolveComponent(
	frame: Frame,
	tables: Tables,
	scan: Scan,
	selector: number,
	slots: number,
): Result<ScanComponent, ImageError> {
	let component = frame.components.find((candidate) => candidate.id === selector);
	if (!component || scan.components.some((entry) => entry.component === component)) {
		return fail(
			"corrupt",
			`The SOS header names component ${selector} that the frame does not hold once`,
		);
	}
	let refining = frame.progressive && scan.approximationHigh !== 0;
	let readsDC = scan.spectralStart === 0 && !refining;
	let readsAC = scan.spectralEnd > 0;
	let dc = readsDC ? tables.dc[slots >> 4] : NO_TABLE;
	let ac = readsAC ? tables.ac[slots & 15] : NO_TABLE;
	if (!dc || !ac)
		return fail("corrupt", `Component ${selector} uses a Huffman table no DHT defined`);
	if (!component.quantization) {
		let quantization = tables.quantization[component.quantizationIndex];
		if (!quantization)
			return fail("corrupt", `Component ${selector} uses a quantization table no DQT defined`);
		component.quantization = quantization.slice();
	}
	return success({ component, dc, ac });
}

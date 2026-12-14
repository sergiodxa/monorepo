import type { BitWriter } from "./bit-writer.js";
/**
 * The encoder's core, one row of MCUs at a time: converts RGBA to level-shifted YCbCr with
 * alpha composited onto a background, subsamples chroma, transforms and quantizes each block,
 * and writes the headers and scans of a baseline or progressive JFIF file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EncodedComponent, ScanSpec } from "./entropy.js";
import type { HuffmanCodes, HuffmanSpec } from "./huffman.js";
import type { JPEG } from "./jpeg.js";

import { CountingSink, WritingSink, countBlock, encodeScan, writeBlock } from "./entropy.js";
import { forwardDCT, quantizationDivisors } from "./fdct.js";
import { assignCodes, optimalSpec } from "./huffman.js";
import {
	CHROMINANCE_QUANTIZATION,
	LUMINANCE_QUANTIZATION,
	STANDARD_HUFFMAN,
	ZIGZAG,
} from "./tables.js";

/** A count table standing in where a key has none, which never happens for a valid encoder. */
const EMPTY_COUNTS = new Int32Array(256);

/** A sample plane standing in where a component has none. */
const EMPTY_PLANE = new Float32Array(64);

/** The JFIF 1.01 `APP0` payload: no thumbnail, 1:1 pixel aspect ratio. */
const JFIF = [0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];

/** The order a baseline scan's `DHT` segments are written in: each component's DC, then AC. */
const BASELINE_KEYS = [0, 2, 1, 3];

/** Everything an encode keeps between rows of MCUs. */
export interface Encoder {
	width: number;
	height: number;
	/** 1 for 4:4:4, 2 for 4:2:0: luma blocks per MCU across and down. */
	sampling: number;
	/** Image rows per MCU row. */
	lines: number;
	mcusPerLine: number;
	mcuRows: number;
	/** Samples per plane line, whole MCUs across. */
	stride: number;
	progressive: boolean;
	/**
	 * Whether every block is kept until the end, so the tables can be optimal or the scans
	 * progressive; otherwise one MCU row is kept and written with the Annex K tables.
	 */
	whole: boolean;
	tables: number[][];
	/** Per table, the quantization multipliers in zigzag order. */
	divisors: Float64Array[];
	components: EncodedComponent[];
	/** One MCU row of Y, Cb and Cr at full resolution, level-shifted to center on 0. */
	planes: Float32Array[];
	/** One MCU row of Cb and Cr averaged over 2×2 squares, for 4:2:0. */
	chroma: Float32Array[];
	background: readonly [number, number, number];
	/** Symbol counts by table key: DC luma, DC chroma, AC luma, AC chroma. */
	counts: Int32Array[];
	/** The DC prediction per component while counting. */
	predictions: Int32Array;
	/** The DC prediction per component while writing. */
	written: Int32Array;
	/** The baseline scan's codes by table key, once its tables are written. */
	codes: HuffmanCodes[];
	workspace: Float64Array;
}

/**
 * The encoder for a `width` × `height` image, with its tables scaled and one MCU row of
 * working memory; blocks for the whole image when the tables are optimized or the file is
 * progressive.
 */
export function createEncoder(width: number, height: number, options: JPEG.EncodeOptions): Encoder {
	let quality = Math.round(options.quality ?? 85);
	let sampling = options.subsampling === "4:4:4" ? 1 : 2;
	let progressive = options.progressive === true;
	let whole = progressive || options.optimize !== false;
	let mcusPerLine = Math.ceil(width / (8 * sampling));
	let mcuRows = Math.ceil(height / (8 * sampling));
	let stride = mcusPerLine * 8 * sampling;
	let tables = [
		scaleTable(LUMINANCE_QUANTIZATION, quality),
		scaleTable(CHROMINANCE_QUANTIZATION, quality),
	];
	let components = [0, 1, 2].map((index) => {
		let componentSampling = index === 0 ? sampling : 1;
		let blocksPerLine = mcusPerLine * componentSampling;
		let rows = (whole ? mcuRows : 1) * componentSampling;
		return {
			id: index + 1,
			horizontal: componentSampling,
			vertical: componentSampling,
			table: index === 0 ? 0 : 1,
			width: Math.ceil((width * componentSampling) / sampling),
			height: Math.ceil((height * componentSampling) / sampling),
			blocksPerLine,
			blocks: new Int16Array(blocksPerLine * rows * 64),
		};
	});
	let lines = 8 * sampling;
	return {
		width,
		height,
		sampling,
		lines,
		mcusPerLine,
		mcuRows,
		stride,
		progressive,
		whole,
		tables,
		divisors: tables.map((table) => quantizationDivisors(table)),
		components,
		planes: [0, 1, 2].map(() => new Float32Array(stride * lines)),
		chroma: sampling === 2 ? [0, 1].map(() => new Float32Array((stride / 2) * 8)) : [],
		background: options.background ?? [255, 255, 255],
		counts: [0, 1, 2, 3].map(() => new Int32Array(256)),
		predictions: new Int32Array(3),
		written: new Int32Array(3),
		codes: [],
		workspace: new Float64Array(64),
	};
}

/**
 * Converts, subsamples, transforms and quantizes MCU row `row` from `data`, whose first row is
 * image row `firstRow`; a baseline encode with optimal tables also counts the row's symbols.
 * `data` must hold the row's image rows, the last image row included when the row reaches it.
 */
export function encodeRow(
	encoder: Encoder,
	row: number,
	data: Uint8ClampedArray,
	firstRow: number,
): void {
	convertRows(encoder, row, data, firstRow);
	if (encoder.sampling === 2) {
		downsample(encoder.planes[1], encoder.chroma[0], encoder.stride);
		downsample(encoder.planes[2], encoder.chroma[1], encoder.stride);
	}
	let { components, stride, divisors, workspace, counts, predictions } = encoder;
	let counting = encoder.whole && !encoder.progressive;
	let storedRow = encoder.whole ? row : 0;
	for (let column = 0; column < encoder.mcusPerLine; column++) {
		for (let index = 0; index < 3; index++) {
			let component = components[index];
			if (!component) continue;
			let sampling = component.horizontal;
			let subsampled = index > 0 && encoder.sampling === 2;
			let source = (subsampled ? encoder.chroma[index - 1] : encoder.planes[index]) ?? EMPTY_PLANE;
			let sourceStride = subsampled ? stride / 2 : stride;
			let table = component.table;
			for (let v = 0; v < sampling; v++) {
				for (let h = 0; h < sampling; h++) {
					let blockColumn = column * sampling + h;
					let at = ((storedRow * sampling + v) * component.blocksPerLine + blockColumn) * 64;
					let from = v * 8 * sourceStride + blockColumn * 8;
					forwardDCT(
						source,
						from,
						sourceStride,
						divisors[table] ?? workspace,
						component.blocks,
						at,
						workspace,
					);
					if (!counting) continue;
					predictions[index] = countBlock(
						component.blocks,
						at,
						predictions[index] ?? 0,
						counts[table] ?? EMPTY_COUNTS,
						counts[table + 2] ?? EMPTY_COUNTS,
					);
				}
			}
		}
	}
}

/**
 * Fills the planes with MCU row `row` as level-shifted Y, Cb and Cr, compositing alpha onto
 * the background and repeating the last column and row into the padding.
 */
function convertRows(
	encoder: Encoder,
	row: number,
	data: Uint8ClampedArray,
	firstRow: number,
): void {
	let { width, height, stride, planes, lines } = encoder;
	let [luma, blue, red] = planes;
	if (!luma || !blue || !red) return;
	let [backRed, backGreen, backBlue] = encoder.background;
	for (let line = 0; line < lines; line++) {
		let y = Math.min(row * lines + line, height - 1);
		let source = (y - firstRow) * width * 4;
		let start = line * stride;
		for (let x = 0; x < width; x++) {
			let at = source + x * 4;
			let r = data[at] as number;
			let g = data[at + 1] as number;
			let b = data[at + 2] as number;
			let a = data[at + 3] as number;
			if (a !== 255) {
				let alpha = a / 255;
				r = r * alpha + backRed * (1 - alpha);
				g = g * alpha + backGreen * (1 - alpha);
				b = b * alpha + backBlue * (1 - alpha);
			}
			let index = start + x;
			luma[index] = 0.299 * r + 0.587 * g + 0.114 * b - 128;
			blue[index] = -0.168735892 * r - 0.331264108 * g + 0.5 * b;
			red[index] = 0.5 * r - 0.418687589 * g - 0.081312411 * b;
		}
		let last = start + width - 1;
		for (let x = start + width; x < start + stride; x++) {
			luma[x] = luma[last] ?? 0;
			blue[x] = blue[last] ?? 0;
			red[x] = red[last] ?? 0;
		}
	}
}

/** Averages each 2×2 square of one MCU row of `plane` into `target`, half as wide and tall. */
function downsample(
	plane: Float32Array | undefined,
	target: Float32Array | undefined,
	stride: number,
): void {
	if (!plane || !target) return;
	let half = stride / 2;
	for (let y = 0; y < 8; y++) {
		let top = y * 2 * stride;
		let bottom = top + stride;
		let out = y * half;
		for (let x = 0; x < half; x++) {
			let left = x * 2;
			target[out + x] =
				((plane[top + left] ?? 0) +
					(plane[top + left + 1] ?? 0) +
					(plane[bottom + left] ?? 0) +
					(plane[bottom + left + 1] ?? 0)) *
				0.25;
		}
	}
}

/**
 * `SOI`, the JFIF `APP0`, the `segments` given (whole application segments, such as the
 * metadata kept from the source), both `DQT` tables and the frame header.
 */
export function writeHeaders(
	writer: BitWriter,
	encoder: Encoder,
	segments: Uint8Array = new Uint8Array(0),
): void {
	let { components, tables } = encoder;
	writer.uint16(0xffd8);
	writer.uint16(0xffe0);
	writer.uint16(2 + JFIF.length);
	writer.bytes(JFIF);
	writer.bytes(segments);
	tables.forEach((table, slot) => {
		writer.uint16(0xffdb);
		writer.uint16(67);
		writer.bytes([
			slot,
			...Array.from({ length: 64 }, (_, index) => table[ZIGZAG[index] ?? 0] ?? 1),
		]);
	});
	writer.uint16(encoder.progressive ? 0xffc2 : 0xffc0);
	writer.uint16(8 + components.length * 3);
	writer.bytes([8]);
	writer.uint16(encoder.height);
	writer.uint16(encoder.width);
	writer.bytes([components.length]);
	for (let component of components) {
		writer.bytes([component.id, (component.horizontal << 4) | component.vertical, component.table]);
	}
}

/**
 * The baseline scan's four `DHT` segments and its `SOS` header: tables optimal for the counted
 * symbols when every block was kept, else the Annex K tables.
 */
export function writeBaselineStart(writer: BitWriter, encoder: Encoder): void {
	for (let key of BASELINE_KEYS) {
		let spec = encoder.whole
			? optimalSpec(encoder.counts[key] ?? EMPTY_COUNTS)
			: (STANDARD_HUFFMAN[key] ?? optimalSpec(EMPTY_COUNTS));
		encoder.codes[key] = assignCodes(spec);
		writeTable(writer, key, spec);
	}
	writeScanHeader(writer, { components: encoder.components, spectralStart: 0, spectralEnd: 63 });
	encoder.written.fill(0);
}

/** Writes the blocks of MCU row `row` to the baseline scan, after {@link writeBaselineStart}. */
export function writeBaselineRow(writer: BitWriter, encoder: Encoder, row: number): void {
	let { components, mcusPerLine, written, codes } = encoder;
	let [lumaDC, chromaDC, lumaAC, chromaAC] = codes;
	if (!lumaDC || !chromaDC || !lumaAC || !chromaAC) return;
	let storedRow = encoder.whole ? row : 0;
	for (let column = 0; column < mcusPerLine; column++) {
		for (let index = 0; index < 3; index++) {
			let component = components[index];
			if (!component) continue;
			let sampling = component.horizontal;
			let dc = index === 0 ? lumaDC : chromaDC;
			let ac = index === 0 ? lumaAC : chromaAC;
			for (let v = 0; v < sampling; v++) {
				for (let h = 0; h < sampling; h++) {
					let block = (storedRow * sampling + v) * component.blocksPerLine + column * sampling + h;
					writer.reserve(512);
					written[index] = writeBlock(
						writer,
						component.blocks,
						block * 64,
						written[index] ?? 0,
						dc,
						ac,
					);
				}
			}
		}
	}
}

/** The scans of a progressive file, each a unit of work a caller may yield between. */
export function progressiveScans(encoder: Encoder): ScanSpec[] {
	return progressiveScript(encoder.components);
}

/** Writes one progressive scan with tables optimal for it. */
export function writeProgressiveScan(writer: BitWriter, encoder: Encoder, scan: ScanSpec): void {
	writeScan(writer, scan, encoder.mcusPerLine, encoder.mcuRows);
}

/**
 * libjpeg's `jpeg_quality_scaling`: quality 50 is the table as given, lower qualities scale
 * it up by `5000 / quality` percent and higher ones down by `200 - 2 * quality` percent,
 * clamped to 1–255 for a baseline file.
 */
export function scaleTable(base: ReadonlyArray<number>, quality: number): number[] {
	let scale = quality < 50 ? Math.floor(5000 / quality) : 200 - quality * 2;
	return base.map((value) => Math.min(255, Math.max(1, Math.floor((value * scale + 50) / 100))));
}

/**
 * A spectral-selection script: every DC coefficient first, then the lowest luminance
 * frequencies, the chrominance, and the rest of the luminance, so an early paint is sharp.
 */
function progressiveScript(components: EncodedComponent[]): ScanSpec[] {
	let [luma, ...chroma] = components;
	if (!luma) return [];
	return [
		{ components, spectralStart: 0, spectralEnd: 0 },
		{ components: [luma], spectralStart: 1, spectralEnd: 5 },
		...chroma.map((component) => ({ components: [component], spectralStart: 1, spectralEnd: 63 })),
		{ components: [luma], spectralStart: 6, spectralEnd: 63 },
	];
}

/** Counts the scan's symbols, writes the optimal tables it needs, then the scan itself. */
function writeScan(
	writer: BitWriter,
	scan: ScanSpec,
	mcusPerLine: number,
	mcusPerColumn: number,
): void {
	let counting = new CountingSink();
	encodeScan(scan, mcusPerLine, mcusPerColumn, counting);
	let codes: Array<HuffmanCodes | undefined> = [];
	let keys = new Set<number>();
	for (let component of scan.components) {
		if (scan.spectralStart === 0) keys.add(component.table);
		if (scan.spectralEnd > 0) keys.add(component.table + 2);
	}
	for (let key of keys) {
		let spec = optimalSpec(counting.frequencies[key] ?? []);
		codes[key] = assignCodes(spec);
		writeTable(writer, key, spec);
	}
	writeScanHeader(writer, scan);
	encodeScan(scan, mcusPerLine, mcusPerColumn, new WritingSink(writer, codes));
	writer.flushBits();
}

/** A `DHT` segment for table key `key`: DC keys 0–1 and AC keys 2–3, luma first. */
function writeTable(writer: BitWriter, key: number, spec: HuffmanSpec): void {
	writer.uint16(0xffc4);
	writer.uint16(2 + 17 + spec.values.length);
	writer.bytes([((key >> 1) << 4) | (key & 1)]);
	writer.bytes(spec.counts);
	writer.bytes(spec.values);
}

/** The `SOS` header naming the scan's components, tables and band. */
function writeScanHeader(writer: BitWriter, scan: ScanSpec): void {
	writer.uint16(0xffda);
	writer.uint16(6 + scan.components.length * 2);
	writer.bytes([scan.components.length]);
	for (let component of scan.components) {
		writer.bytes([component.id, (component.table << 4) | component.table]);
	}
	writer.bytes([scan.spectralStart, scan.spectralEnd, 0]);
}

/**
 * Reads a baseline or progressive Huffman-coded JPEG into straight RGBA: walks the marker
 * segments, decodes every scan into coefficients, then reconstructs and converts the pixels
 * once at the end. Every failure is an `ImageError` value; nothing throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { success } from "@sdxc/result";

import type { ColorTransform } from "./color.js";
import type { Frame, Tables } from "./frame.js";
import type { JPEG } from "./jpeg.js";

import { BitReader } from "./bit-reader.js";
import { toRGBA } from "./color.js";
import { fail } from "./error.js";
import { readOrientation } from "./exif.js";
import {
	createTables,
	isFrameMarker,
	parseFrame,
	parseHuffman,
	parseQuantization,
	parseScan,
} from "./frame.js";
import { END_OF_IMAGE, START_OF_SCAN, hex, readSegment, sniff } from "./markers.js";
import { decodeScan } from "./scan.js";

/** The most scans one file may hold, bounding the work a forged progressive file causes. */
const MAX_SCANS = 1000;

/** Component identifiers `R`, `G`, `B`, which mark an RGB file that has no `APP14`. */
const RGB_IDENTIFIERS = [0x52, 0x47, 0x42];

/** What the segments read so far established. */
interface DecodeState {
	bytes: Uint8Array;
	frame: Frame | undefined;
	tables: Tables;
	restartInterval: number;
	/** The `APP14` color transform flag, when an Adobe segment was present. */
	adobeTransform: number | undefined;
	jfif: boolean;
	orientation: JPEG.Orientation | undefined;
	scans: number;
}

/**
 * The image's pixels as stored, with its Exif orientation. Arithmetic-coded, lossless,
 * hierarchical and 12-bit files fail as `"unsupported"`; a bad marker, table or Huffman code
 * as `"corrupt"`; a file cut short as `"truncated"`.
 *
 * @example let photo = await decode(bytes); if (isSuccess(photo)) photo.data.orientation;
 */
export async function decode(bytes: Uint8Array): Promise<Result<JPEG.Image, ImageError>> {
	return decodeBytes(bytes);
}

/** The synchronous decode behind {@link decode}. */
function decodeBytes(bytes: Uint8Array): Result<JPEG.Image, ImageError> {
	if (!sniff(bytes)) return fail("format", "The bytes do not start with the JPEG SOI marker");
	let state: DecodeState = {
		bytes,
		frame: undefined,
		tables: createTables(),
		restartInterval: 0,
		adobeTransform: undefined,
		jfif: false,
		orientation: undefined,
		scans: 0,
	};
	let position = 2;
	for (;;) {
		let segment = readSegment(bytes, position);
		if (segment.status === "failure") return endsEarly(state) ? finish(state) : segment;
		let { marker, payload, end } = segment.data;
		if (marker === END_OF_IMAGE) return finish(state);
		let next =
			marker === START_OF_SCAN
				? readScan(state, payload, end)
				: readTables(state, marker, payload, end);
		if (next.status === "failure") return next;
		position = next.data;
	}
}

/** Applies a segment that is not a scan, returning where the next one starts. */
function readTables(
	state: DecodeState,
	marker: number,
	payload: Uint8Array,
	end: number,
): Result<number, ImageError> {
	let applied = applySegment(state, marker, payload);
	if (applied.status === "failure") return applied;
	return success(end);
}

/** Records what one segment defines; application segments the decoder has no use for are skipped. */
function applySegment(
	state: DecodeState,
	marker: number,
	payload: Uint8Array,
): Result<null, ImageError> {
	if (isFrameMarker(marker)) {
		if (state.frame) return fail("corrupt", "The file holds a second SOF frame header");
		let frame = parseFrame(marker, payload);
		if (frame.status === "failure") return frame;
		state.frame = frame.data;
		return success(null);
	}
	if (marker === 0xc4) return parseHuffman(payload, state.tables);
	if (marker === 0xdb) return parseQuantization(payload, state.tables);
	if (marker === 0xdd) return readRestartInterval(state, payload);
	if (marker === 0xd8) return fail("corrupt", "A second SOI marker inside the image");
	if (marker === 0xde || marker === 0xdf)
		return fail("unsupported", `Hierarchical JPEG (FF${hex(marker)})`);
	readApplicationSegment(state, marker, payload);
	return success(null);
}

/** Stores the `DRI` interval, in MCUs between restart markers; 0 turns restarts off. */
function readRestartInterval(state: DecodeState, payload: Uint8Array): Result<null, ImageError> {
	if (payload.length !== 2) return fail("corrupt", "The DRI segment is not 2 bytes long");
	state.restartInterval = ((payload[0] ?? 0) << 8) | (payload[1] ?? 0);
	return success(null);
}

/** Notes the JFIF, Exif and Adobe segments that decide color and orientation. */
function readApplicationSegment(state: DecodeState, marker: number, payload: Uint8Array): void {
	let tag = String.fromCharCode(...payload.subarray(0, 5));
	if (marker === 0xe0 && tag === "JFIF\0") state.jfif = true;
	if (marker === 0xe1 && state.orientation === undefined)
		state.orientation = readOrientation(payload);
	if (marker === 0xee && tag === "Adobe" && payload.length >= 12)
		state.adobeTransform = payload[11];
}

/** Decodes one scan's entropy-coded data, returning where the segment after it starts. */
function readScan(
	state: DecodeState,
	payload: Uint8Array,
	end: number,
): Result<number, ImageError> {
	let frame = state.frame;
	if (!frame) return fail("corrupt", "An SOS scan comes before the SOF frame header");
	state.scans += 1;
	if (state.scans > MAX_SCANS)
		return fail("corrupt", `The file holds more than ${MAX_SCANS} scans`);
	let scan = parseScan(payload, frame, state.tables);
	if (scan.status === "failure") return scan;
	let reader = new BitReader(state.bytes, end);
	let status = decodeScan(frame, scan.data, reader, state.restartInterval);
	if (status === "truncated") return fail("truncated", `The file ends inside scan ${state.scans}`);
	if (status === "corrupt")
		return fail("corrupt", `Scan ${state.scans} holds an invalid Huffman code or run`);
	if (status === "marker") {
		return fail(
			"corrupt",
			`Marker FF${hex(reader.marker)} interrupts scan ${state.scans} before its last MCU`,
		);
	}
	return success(reader.end());
}

/**
 * Whether a file that ends without `EOI` still holds a whole image: a sequential frame whose
 * every component was scanned. A progressive file cut between scans may be missing detail.
 */
function endsEarly(state: DecodeState): boolean {
	let frame = state.frame;
	if (!frame || frame.progressive) return false;
	return frame.components.every((component) => component.quantization !== undefined);
}

/** Converts the decoded coefficients into the returned image. */
function finish(state: DecodeState): Result<JPEG.Image, ImageError> {
	let frame = state.frame;
	if (!frame) return fail("corrupt", "The image has no SOF frame header");
	let unscanned = frame.components.find((component) => component.quantization === undefined);
	if (unscanned) return fail("corrupt", `Component ${unscanned.id} appears in no scan`);
	let data = toRGBA(frame, colorTransform(state, frame));
	return success({
		width: frame.width,
		height: frame.height,
		data,
		orientation: state.orientation ?? 1,
	});
}

/** How the components map to RGB, by count, then Adobe's transform flag, then JFIF and IDs. */
function colorTransform(state: DecodeState, frame: Frame): ColorTransform {
	let count = frame.components.length;
	if (count === 1) return "gray";
	if (count === 4) {
		if (state.adobeTransform === undefined) return "cmyk";
		return state.adobeTransform === 2 ? "ycck" : "inverted-cmyk";
	}
	if (state.adobeTransform !== undefined) return state.adobeTransform === 0 ? "rgb" : "ycbcr";
	let rgb = frame.components.every((component, index) => component.id === RGB_IDENTIFIERS[index]);
	return !state.jfif && rgb ? "rgb" : "ycbcr";
}

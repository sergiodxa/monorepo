import type { ImageError } from "@sdxc/image";
/**
 * Decodes a VP8 key frame into Y, U and V planes: per macroblock, its modes from the first
 * partition and its coefficients from a token partition, then prediction plus inverse
 * transforms, and finally the loop filter over every macroblock in raster order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { MAX_PIXELS, truncated, unsupported } from "../errors.js";

import type { FilterStrength } from "./filter.js";
import type { FrameHeader } from "./header.js";
import type { MacroblockModes, ModeContext } from "./modes.js";
import type { NonZeroContext } from "./residuals.js";

import { normalEdge, simpleEdge } from "./filter.js";
import { readFrameHeader } from "./header.js";
import { DC_PRED, readModes } from "./modes.js";
import {
	predictBlock,
	predictSubblock,
	STRIDE,
	U_OFFSET,
	V_OFFSET,
	WORK_SIZE,
	Y_OFFSET,
} from "./predict.js";
import { readResiduals } from "./residuals.js";
import { inverseDct } from "./transform.js";

/** The decoded planes, each padded to whole macroblocks. */
export interface Planes {
	width: number;
	height: number;
	y: Uint8Array;
	u: Uint8Array;
	v: Uint8Array;
	/** Bytes per row of `y`; `u` and `v` use half. */
	stride: number;
}

/** State carried across the macroblock loop. */
interface Decoder {
	header: FrameHeader;
	columns: number;
	rows: number;
	planes: Planes;
	work: Uint8Array;
	coefficients: Int16Array;
	modeContext: ModeContext;
	nonZero: NonZeroContext;
	/** The unfiltered bottom row of each macroblock above: 16 luma, 8 U and 8 V per column. */
	top: Uint8Array;
	/** Filter strength per macroblock, or `undefined` when the frame is not filtered. */
	strengths: Array<FilterStrength | undefined>;
	/** Whether each macroblock's inner edges are filtered. */
	inner: Uint8Array;
	/** Filter strengths per segment, for 16×16 (index 0) and split (index 1) macroblocks. */
	segmentStrengths: Array<[FilterStrength, FilterStrength]> | undefined;
}

/** The filter strength for one segment and prediction kind (RFC 6386, section 9.6). */
function filterStrength(header: FrameHeader, segment: number, split: boolean): FilterStrength {
	let { filter, segmentation } = header;
	let level = filter.level;
	if (segmentation.enabled) {
		level = segmentation.filterLevel[segment] ?? 0;
		if (!segmentation.absolute) level += filter.level;
	}
	if (filter.useDeltas) level += filter.referenceDelta + (split ? filter.modeDelta : 0);
	level = Math.min(63, Math.max(0, level));
	if (level === 0) return { limit: 0, interior: 0, hevThreshold: 0 };
	let interior = level;
	if (filter.sharpness > 0) {
		interior >>= filter.sharpness > 4 ? 2 : 1;
		interior = Math.min(interior, 9 - filter.sharpness);
	}
	interior = Math.max(interior, 1);
	let hevThreshold = 0;
	if (level >= 40) hevThreshold = 2;
	else if (level >= 15) hevThreshold = 1;
	return { limit: 2 * level + interior, interior, hevThreshold };
}

/** Sets up the decoder for a frame whose headers are read. */
function createDecoder(header: FrameHeader): Decoder {
	let columns = (header.width + 15) >> 4;
	let rows = (header.height + 15) >> 4;
	let stride = columns * 16;
	let segmentStrengths: Decoder["segmentStrengths"];
	if (header.filter.level > 0) {
		segmentStrengths = [0, 1, 2, 3].map((segment) => [
			filterStrength(header, segment, false),
			filterStrength(header, segment, true),
		]);
	}
	return {
		header,
		columns,
		rows,
		planes: {
			width: header.width,
			height: header.height,
			y: new Uint8Array(stride * rows * 16),
			u: new Uint8Array((stride / 2) * rows * 8),
			v: new Uint8Array((stride / 2) * rows * 8),
			stride,
		},
		work: new Uint8Array(WORK_SIZE),
		coefficients: new Int16Array(384),
		modeContext: { above: new Uint8Array(columns * 4), left: new Uint8Array(4) },
		nonZero: {
			above: new Uint8Array(columns * 8),
			aboveY2: new Uint8Array(columns),
			left: new Uint8Array(8),
			leftY2: 0,
		},
		top: new Uint8Array(columns * 32),
		strengths: [],
		inner: new Uint8Array(columns * rows),
		segmentStrengths,
	};
}

/** Prepares the work area's borders at the start of macroblock row `y`. */
function startRow(work: Uint8Array, y: number) {
	for (let row = 0; row < 16; row++) work[Y_OFFSET + row * STRIDE - 1] = 129;
	for (let row = 0; row < 8; row++) {
		work[U_OFFSET + row * STRIDE - 1] = 129;
		work[V_OFFSET + row * STRIDE - 1] = 129;
	}
	if (y > 0) {
		work[Y_OFFSET - STRIDE - 1] = 129;
		work[U_OFFSET - STRIDE - 1] = 129;
		work[V_OFFSET - STRIDE - 1] = 129;
	} else {
		work.fill(127, Y_OFFSET - STRIDE - 1, Y_OFFSET - STRIDE + 20);
		work.fill(127, U_OFFSET - STRIDE - 1, U_OFFSET - STRIDE + 8);
		work.fill(127, V_OFFSET - STRIDE - 1, V_OFFSET - STRIDE + 8);
	}
}

/** Copies `length` bytes from `source[from]` to `target[to]`. */
function copy(source: Uint8Array, from: number, target: Uint8Array, to: number, length: number) {
	for (let index = 0; index < length; index++) target[to + index] = source[from + index] as number;
}

/**
 * Moves the last four columns of a `size`-wide block, border row included, into the four
 * columns left of it, so they become the next macroblock's left neighbours.
 */
function shiftLeftColumn(work: Uint8Array, at: number, size: number, rows: number) {
	for (let row = -1; row < rows; row++)
		copy(work, at + row * STRIDE + size - 4, work, at + row * STRIDE - 4, 4);
}

/**
 * Loads the borders of macroblock `(x, y)`: the left column from the previous macroblock's
 * right column, and the row above from the saved unfiltered bottom rows.
 */
function loadBorders(decoder: Decoder, x: number, y: number) {
	let { work, top } = decoder;
	if (x > 0) {
		shiftLeftColumn(work, Y_OFFSET, 16, 16);
		shiftLeftColumn(work, U_OFFSET, 8, 8);
		shiftLeftColumn(work, V_OFFSET, 8, 8);
	}
	if (y > 0) {
		copy(top, x * 32, work, Y_OFFSET - STRIDE, 16);
		copy(top, x * 32 + 16, work, U_OFFSET - STRIDE, 8);
		copy(top, x * 32 + 24, work, V_OFFSET - STRIDE, 8);
	}
}

/**
 * Fills the above-right pixels the right column of sub-blocks reads: the next macroblock's
 * saved row, or the last pixel above repeated at the frame's right edge, copied down beside
 * sub-block rows 1–3.
 */
function loadAboveRight(decoder: Decoder, x: number, y: number) {
	let { work, top } = decoder;
	let at = Y_OFFSET - STRIDE + 16;
	if (y > 0) {
		if (x >= decoder.columns - 1) work.fill(top[x * 32 + 15] as number, at, at + 4);
		else work.set(top.subarray((x + 1) * 32, (x + 1) * 32 + 4), at);
	}
	for (let row = 1; row < 4; row++) work.copyWithin(at + row * 4 * STRIDE, at, at + 4);
}

/** Whether the 16 coefficients at `offset` are all zero. */
function isEmpty(coefficients: Int16Array, offset: number): boolean {
	for (let index = offset; index < offset + 16; index++)
		if (coefficients[index] !== 0) return false;
	return true;
}

/** Adds the inverse transform of block `block` at `at` when it has coefficients. */
function addResidual(decoder: Decoder, block: number, at: number) {
	if (isEmpty(decoder.coefficients, block * 16)) return;
	inverseDct(decoder.coefficients, block * 16, decoder.work, at, STRIDE);
}

/** Predicts and reconstructs macroblock `(x, y)` in the work area. */
function reconstruct(decoder: Decoder, modes: MacroblockModes, x: number, y: number) {
	let { work } = decoder;
	if (modes.split) {
		loadAboveRight(decoder, x, y);
		for (let block = 0; block < 16; block++) {
			let at = Y_OFFSET + (block >> 2) * 4 * STRIDE + (block & 3) * 4;
			predictSubblock(work, at, modes.subblocks[block] as number);
			addResidual(decoder, block, at);
		}
	} else {
		predictBlock(work, Y_OFFSET, 16, modes.luma, x, y);
		for (let block = 0; block < 16; block++) {
			addResidual(decoder, block, Y_OFFSET + (block >> 2) * 4 * STRIDE + (block & 3) * 4);
		}
	}
	for (let [plane, offset] of [
		[0, U_OFFSET],
		[1, V_OFFSET],
	] as const) {
		predictBlock(work, offset, 8, modes.chroma, x, y);
		for (let block = 0; block < 4; block++) {
			addResidual(
				decoder,
				16 + plane * 4 + block,
				offset + (block >> 1) * 4 * STRIDE + (block & 1) * 4,
			);
		}
	}
}

/** Copies the reconstructed macroblock into the planes and saves its bottom rows. */
function store(decoder: Decoder, x: number, y: number) {
	let { work, planes, top } = decoder;
	let chromaStride = planes.stride / 2;
	for (let row = 0; row < 16; row++) {
		copy(work, Y_OFFSET + row * STRIDE, planes.y, (y * 16 + row) * planes.stride + x * 16, 16);
	}
	for (let row = 0; row < 8; row++) {
		let target = (y * 8 + row) * chromaStride + x * 8;
		copy(work, U_OFFSET + row * STRIDE, planes.u, target, 8);
		copy(work, V_OFFSET + row * STRIDE, planes.v, target, 8);
	}
	copy(work, Y_OFFSET + 15 * STRIDE, top, x * 32, 16);
	copy(work, U_OFFSET + 7 * STRIDE, top, x * 32 + 16, 8);
	copy(work, V_OFFSET + 7 * STRIDE, top, x * 32 + 24, 8);
}

/** Decodes macroblock row `y`; a partition read past its end fails as truncated. */
function decodeRow(decoder: Decoder, y: number): ImageError | undefined {
	let { header } = decoder;
	let partition = header.partitions[y % header.partitions.length];
	if (!partition) return truncated("VP8 token partition is missing");
	decoder.modeContext.left.fill(DC_PRED);
	decoder.nonZero.left.fill(0);
	decoder.nonZero.leftY2 = 0;
	startRow(decoder.work, y);
	for (let x = 0; x < decoder.columns; x++) {
		let modes = readModes(header, decoder.modeContext, x);
		let quantizer = header.quantizers[modes.segment] as Int32Array;
		let nonZero = readResiduals(
			partition,
			header.probabilities,
			decoder.nonZero,
			x,
			modes,
			quantizer,
			decoder.coefficients,
		);
		if (header.modes.eof || partition.eof) return truncated(`VP8 data ends in macroblock row ${y}`);
		let index = y * decoder.columns + x;
		decoder.strengths[index] = decoder.segmentStrengths?.[modes.segment]?.[modes.split ? 1 : 0];
		decoder.inner[index] = modes.split || nonZero ? 1 : 0;
		loadBorders(decoder, x, y);
		reconstruct(decoder, modes, x, y);
		store(decoder, x, y);
	}
	return undefined;
}

/** Filters the luma edges of one macroblock with the simple filter. */
function filterSimple(decoder: Decoder, x: number, y: number, limit: number, inner: boolean) {
	let { y: plane, stride } = decoder.planes;
	let origin = y * 16 * stride + x * 16;
	if (x > 0) simpleEdge(plane, origin, 1, stride, 16, limit + 4);
	if (inner) for (let i = 4; i < 16; i += 4) simpleEdge(plane, origin + i, 1, stride, 16, limit);
	if (y > 0) simpleEdge(plane, origin, stride, 1, 16, limit + 4);
	if (inner)
		for (let i = 4; i < 16; i += 4) simpleEdge(plane, origin + i * stride, stride, 1, 16, limit);
}

/** Which edges of a macroblock the loop filter runs on. */
interface Edges {
	left: boolean;
	top: boolean;
	inner: boolean;
}

/** Filters one plane's edges of one macroblock, `size` pixels square, with the normal filter. */
function filterPlane(
	plane: Uint8Array,
	origin: number,
	stride: number,
	size: number,
	strength: FilterStrength,
	edges: Edges,
) {
	let { limit } = strength;
	if (edges.left) normalEdge(plane, origin, 1, stride, size, strength, limit + 4, true);
	if (edges.inner) {
		for (let i = 4; i < size; i += 4)
			normalEdge(plane, origin + i, 1, stride, size, strength, limit, false);
	}
	if (edges.top) normalEdge(plane, origin, stride, 1, size, strength, limit + 4, true);
	if (edges.inner) {
		for (let i = 4; i < size; i += 4) {
			normalEdge(plane, origin + i * stride, stride, 1, size, strength, limit, false);
		}
	}
}

/** Runs the loop filter over every macroblock in raster order. */
function filterFrame(decoder: Decoder) {
	let { planes, header } = decoder;
	let chromaStride = planes.stride / 2;
	for (let y = 0; y < decoder.rows; y++) {
		for (let x = 0; x < decoder.columns; x++) {
			let index = y * decoder.columns + x;
			let strength = decoder.strengths[index];
			if (!strength || strength.limit === 0) continue;
			let inner = decoder.inner[index] === 1;
			if (header.filter.simple) {
				filterSimple(decoder, x, y, strength.limit, inner);
				continue;
			}
			let edges = { left: x > 0, top: y > 0, inner };
			filterPlane(planes.y, y * 16 * planes.stride + x * 16, planes.stride, 16, strength, edges);
			filterPlane(planes.u, y * 8 * chromaStride + x * 8, chromaStride, 8, strength, edges);
			filterPlane(planes.v, y * 8 * chromaStride + x * 8, chromaStride, 8, strength, edges);
		}
	}
}

/**
 * Decodes a `VP8 ` chunk payload into its Y, U and V planes. Every macroblock spends more
 * than one bit of the first partition on its fixed-probability modes, so a partition too short
 * for the frame's size fails before the planes are allocated.
 */
export function decodeLossy(data: Uint8Array): Result<Planes, ImageError> {
	let header = readFrameHeader(data);
	if (isFailure(header)) return header;
	let { width, height } = header.data;
	if (width * height > MAX_PIXELS)
		return failure(unsupported(`${width}×${height} exceeds ${MAX_PIXELS} pixels`));
	let macroblocks = ((width + 15) >> 4) * ((height + 15) >> 4);
	if (macroblocks > 8 * (header.data.partitionSize + 2)) {
		return failure(truncated(`VP8 first partition is too short for ${macroblocks} macroblocks`));
	}
	let decoder = createDecoder(header.data);
	for (let y = 0; y < decoder.rows; y++) {
		let error = decodeRow(decoder, y);
		if (error) return failure(error);
	}
	if (decoder.segmentStrengths) filterFrame(decoder);
	return success(decoder.planes);
}

import type { ImageError, Slicer } from "@sdxc/image";
/**
 * Decodes a VP8 key frame row by row: a macroblock row's modes from the first partition and
 * its coefficients from a token partition, then prediction plus inverse transforms, the loop
 * filter over the row, and the conversion of every pixel row the filter has finished to RGBA.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Planes } from "../yuv.js";

import { MAX_PIXELS, truncated, unsupported } from "../errors.js";
import { convertRows } from "../yuv.js";

import type { FilterStrength } from "./filter.js";
import type { FrameTag } from "./frame-tag.js";
import type { FrameHeader } from "./header.js";
import type { ModeContext, RowModes } from "./modes.js";
import type { BlockKinds, NonZeroContext } from "./residuals.js";

import { normalEdge, simpleEdge } from "./filter.js";
import { readFrameTag } from "./frame-tag.js";
import { readFrameHeader } from "./header.js";
import { createRowModes, readRowModes } from "./modes.js";
import {
	predictBlock,
	predictSubblock,
	STRIDE,
	U_OFFSET,
	V_OFFSET,
	WORK_SIZE,
	Y_OFFSET,
} from "./predict.js";
import { clearContext, readResiduals } from "./residuals.js";
import { inverseDc, inverseDct } from "./transform.js";

/** Coefficients per macroblock: 16 luma, 4 U and 4 V blocks of 16. */
const MACROBLOCK_COEFFICIENTS = 384;

/** The strength that leaves a macroblock unfiltered. */
const UNFILTERED: FilterStrength = { limit: 0, interior: 0, hevThreshold: 0 };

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
	if (level === 0) return UNFILTERED;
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

/**
 * Filters one plane's edges of macroblock `(x, y)`, `size` pixels square at `at`, with the
 * normal filter: the left edge, the inner vertical edges, the top edge, the inner horizontal ones.
 */
function filterPlane(
	plane: Uint8ClampedArray,
	at: number,
	step: number,
	size: number,
	strength: FilterStrength,
	x: number,
	y: number,
	inner: boolean,
) {
	let limit = strength.limit;
	if (x > 0) normalEdge(plane, at, 1, step, size, strength, limit + 4, true);
	if (inner) {
		for (let i = 4; i < size; i += 4)
			normalEdge(plane, at + i, 1, step, size, strength, limit, false);
	}
	if (y > 0) normalEdge(plane, at, step, 1, size, strength, limit + 4, true);
	if (inner) {
		for (let i = 4; i < size; i += 4) {
			normalEdge(plane, at + i * step, step, 1, size, strength, limit, false);
		}
	}
}

/**
 * A VP8 frame being decoded one macroblock row at a time into preallocated planes and an RGBA
 * buffer. `rows` macroblock rows are done once `row` reaches it, and `ready` output pixel
 * rows of `out` are final.
 */
export class LossyDecoder {
	readonly header: FrameHeader;
	readonly columns: number;
	readonly rows: number;
	readonly planes: Planes;
	/** The RGBA pixels, written as words through `#pixels`. */
	readonly out: Uint8ClampedArray;
	/** The next macroblock row to decode. */
	row = 0;
	/** Output pixel rows of `out` that are final. */
	ready = 0;
	readonly #pixels: Uint32Array;
	readonly #work = new Uint8ClampedArray(WORK_SIZE);
	/** One macroblock row of coefficients, zeroed again by the transforms that read them. */
	readonly #coefficients: Int16Array;
	readonly #modes: RowModes;
	readonly #modeContext: ModeContext;
	readonly #nonZero: NonZeroContext;
	readonly #kinds: BlockKinds = { luma: 0, chroma: 0 };
	/** Per column: luma block kinds, chroma block kinds. */
	readonly #blockKinds: Int32Array;
	/** Per column: whether the inner edges are filtered. */
	readonly #inner: Uint8Array;
	/** The unfiltered bottom row of each macroblock above: 16 luma, 8 U and 8 V per column. */
	readonly #top: Uint8ClampedArray;
	/** Filter strengths per segment, for 16×16 (index 0) and split (index 1) macroblocks. */
	readonly #strengths: FilterStrength[] | undefined;
	/** The macroblock row whose modes are read, so a row decoded again reads them once. */
	#modesRow = -1;
	/** The token partition's state and the coefficient context before the current row. */
	readonly #saved = { position: 0, value: 0, range: 0, bits: 0 };
	readonly #savedAbove: Uint8Array;
	readonly #savedAboveY2: Uint8Array;

	/**
	 * @param header - The frame's headers, positioned at the first macroblock's modes
	 * @param out - Where the RGBA pixels go, `width * height * 4` bytes; allocated when omitted
	 */
	constructor(header: FrameHeader, out?: Uint8ClampedArray) {
		this.header = header;
		let columns = (header.width + 15) >> 4;
		let rows = (header.height + 15) >> 4;
		let stride = columns * 16;
		this.columns = columns;
		this.rows = rows;
		this.planes = {
			width: header.width,
			height: header.height,
			y: new Uint8ClampedArray(stride * rows * 16),
			u: new Uint8ClampedArray((stride / 2) * rows * 8),
			v: new Uint8ClampedArray((stride / 2) * rows * 8),
			stride,
		};
		this.out = out ?? new Uint8ClampedArray(header.width * header.height * 4);
		this.#pixels = new Uint32Array(
			this.out.buffer,
			this.out.byteOffset,
			header.width * header.height,
		);
		this.#coefficients = new Int16Array(columns * MACROBLOCK_COEFFICIENTS);
		this.#modes = createRowModes(columns);
		this.#modeContext = { above: new Uint8Array(columns * 4), left: new Uint8Array(4) };
		this.#nonZero = {
			above: new Uint8Array(columns * 8),
			aboveY2: new Uint8Array(columns),
			left: new Uint8Array(8),
			leftY2: 0,
		};
		this.#blockKinds = new Int32Array(columns * 2);
		this.#inner = new Uint8Array(columns);
		this.#top = new Uint8ClampedArray(columns * 32);
		this.#savedAbove = new Uint8Array(columns * 8);
		this.#savedAboveY2 = new Uint8Array(columns);
		if (header.filter.level > 0) {
			this.#strengths = [];
			for (let segment = 0; segment < 4; segment++) {
				this.#strengths.push(
					filterStrength(header, segment, false),
					filterStrength(header, segment, true),
				);
			}
		}
	}

	/** Whether the next row's token partition ran out of the bytes received so far. */
	get starved(): boolean {
		let partitions = this.header.partitions;
		return partitions[this.row % partitions.length]?.starved ?? false;
	}

	/** Points every partition at a longer buffer, `available` bytes of it received. */
	extend(bytes: Uint8Array, available: number): void {
		this.header.modes.extend(bytes, available);
		for (let partition of this.header.partitions) partition.extend(bytes, available);
	}

	/**
	 * Undoes a row that ran out of bytes: its token partition and coefficient context go back
	 * to where the row started, so it decodes again once more bytes arrive.
	 */
	rewind(): void {
		let partitions = this.header.partitions;
		let partition = partitions[this.row % partitions.length];
		if (!partition) return;
		let saved = this.#saved;
		partition.position = saved.position;
		partition.value = saved.value;
		partition.range = saved.range;
		partition.bits = saved.bits;
		partition.eof = false;
		this.#nonZero.above.set(this.#savedAbove);
		this.#nonZero.aboveY2.set(this.#savedAboveY2);
		this.#coefficients.fill(0);
	}

	/**
	 * Decodes the next macroblock row, filters it and converts the pixel rows it finishes.
	 *
	 * @returns `undefined`, or `"truncated"` when its modes or tokens run past the bytes; check
	 * `starved` to tell a stream still arriving from a file cut short
	 */
	decodeRow(): ImageError | undefined {
		let y = this.row;
		let header = this.header;
		let partition = header.partitions[y % header.partitions.length];
		if (!partition) return truncated("VP8 token partition is missing");
		if (this.#modesRow !== y) {
			readRowModes(header, this.#modeContext, this.#modes, this.columns);
			if (header.modes.eof) return truncated(`VP8 modes end in macroblock row ${y}`);
			this.#modesRow = y;
		}
		let saved = this.#saved;
		saved.position = partition.position;
		saved.value = partition.value;
		saved.range = partition.range;
		saved.bits = partition.bits;
		this.#savedAbove.set(this.#nonZero.above);
		this.#savedAboveY2.set(this.#nonZero.aboveY2);
		let nonZero = this.#nonZero;
		nonZero.left.fill(0);
		nonZero.leftY2 = 0;
		let modes = this.#modes;
		for (let x = 0; x < this.columns; x++) {
			let split = modes.split[x] === 1;
			let coded = false;
			if (modes.skip[x]) {
				clearContext(nonZero, x, split);
				this.#kinds.luma = 0;
				this.#kinds.chroma = 0;
			} else {
				coded = readResiduals(
					partition,
					header.probabilities,
					nonZero,
					x,
					split,
					header.quantizers[modes.segment[x] as number] as Int32Array,
					this.#coefficients,
					x * MACROBLOCK_COEFFICIENTS,
					this.#kinds,
				);
			}
			this.#blockKinds[x * 2] = this.#kinds.luma;
			this.#blockKinds[x * 2 + 1] = this.#kinds.chroma;
			this.#inner[x] = split || coded ? 1 : 0;
		}
		if (partition.eof) return truncated(`VP8 data ends in macroblock row ${y}`);
		this.#startRow(y);
		for (let x = 0; x < this.columns; x++) {
			this.#loadBorders(x, y);
			this.#reconstruct(x, y);
			this.#store(x, y);
		}
		if (this.#strengths) this.#filterRow(y);
		this.row = y + 1;
		this.#convert();
		return undefined;
	}

	/** Prepares the work area's left and corner borders at the start of macroblock row `y`. */
	#startRow(y: number) {
		let work = this.#work;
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

	/**
	 * Loads the borders of macroblock `(x, y)`: the left columns (border row included) from the
	 * previous macroblock's right columns, and the row above from the saved unfiltered rows.
	 */
	#loadBorders(x: number, y: number) {
		let work = this.#work;
		if (x > 0) {
			for (let row = Y_OFFSET - STRIDE - 4; row < Y_OFFSET + 16 * STRIDE; row += STRIDE) {
				work[row] = work[row + 16] as number;
				work[row + 1] = work[row + 17] as number;
				work[row + 2] = work[row + 18] as number;
				work[row + 3] = work[row + 19] as number;
			}
			for (let row = U_OFFSET - STRIDE - 4; row < U_OFFSET + 8 * STRIDE; row += STRIDE) {
				work[row] = work[row + 8] as number;
				work[row + 1] = work[row + 9] as number;
				work[row + 2] = work[row + 10] as number;
				work[row + 3] = work[row + 11] as number;
				work[row + 16] = work[row + 24] as number;
				work[row + 17] = work[row + 25] as number;
				work[row + 18] = work[row + 26] as number;
				work[row + 19] = work[row + 27] as number;
			}
		}
		if (y > 0) {
			let top = this.#top;
			let at = x * 32;
			for (let index = 0; index < 16; index++)
				work[Y_OFFSET - STRIDE + index] = top[at + index] as number;
			for (let index = 0; index < 8; index++) {
				work[U_OFFSET - STRIDE + index] = top[at + 16 + index] as number;
				work[V_OFFSET - STRIDE + index] = top[at + 24 + index] as number;
			}
		}
	}

	/**
	 * Fills the above-right pixels the right column of sub-blocks reads: the next macroblock's
	 * saved row, or the last pixel above repeated at the frame's right edge, copied down beside
	 * sub-block rows 1–3.
	 */
	#loadAboveRight(x: number, y: number) {
		let work = this.#work;
		let top = this.#top;
		let at = Y_OFFSET - STRIDE + 16;
		if (y > 0) {
			if (x >= this.columns - 1) work.fill(top[x * 32 + 15] as number, at, at + 4);
			else
				for (let index = 0; index < 4; index++)
					work[at + index] = top[(x + 1) * 32 + index] as number;
		}
		for (let row = at + 4 * STRIDE; row < at + 16 * STRIDE; row += 4 * STRIDE) {
			work[row] = work[at] as number;
			work[row + 1] = work[at + 1] as number;
			work[row + 2] = work[at + 2] as number;
			work[row + 3] = work[at + 3] as number;
		}
	}

	/** Predicts and reconstructs macroblock `(x, y)` in the work area. */
	#reconstruct(x: number, y: number) {
		let work = this.#work;
		let modes = this.#modes;
		let coefficients = this.#coefficients;
		let base = x * MACROBLOCK_COEFFICIENTS;
		let luma = this.#blockKinds[x * 2] as number;
		let split = modes.split[x] === 1;
		if (split) this.#loadAboveRight(x, y);
		else predictBlock(work, Y_OFFSET, 16, modes.luma[x] as number, x, y);
		for (let block = 0; block < 16; block++) {
			let at = Y_OFFSET + (block >> 2) * 4 * STRIDE + (block & 3) * 4;
			if (split) predictSubblock(work, at, modes.subblocks[x * 16 + block] as number);
			let kind = (luma >>> (block * 2)) & 3;
			if (kind > 1) inverseDct(coefficients, base + block * 16, work, at, STRIDE);
			else if (kind === 1) inverseDc(coefficients, base + block * 16, work, at, STRIDE);
		}
		let chroma = this.#blockKinds[x * 2 + 1] as number;
		let mode = modes.chroma[x] as number;
		predictBlock(work, U_OFFSET, 8, mode, x, y);
		predictBlock(work, V_OFFSET, 8, mode, x, y);
		for (let block = 0; block < 8; block++) {
			let kind = (chroma >>> (block * 2)) & 3;
			if (kind === 0) continue;
			let origin = block < 4 ? U_OFFSET : V_OFFSET;
			let at = origin + ((block >> 1) & 1) * 4 * STRIDE + (block & 1) * 4;
			let offset = base + (16 + block) * 16;
			if (kind > 1) inverseDct(coefficients, offset, work, at, STRIDE);
			else inverseDc(coefficients, offset, work, at, STRIDE);
		}
	}

	/** Copies the reconstructed macroblock into the planes and saves its bottom rows. */
	#store(x: number, y: number) {
		let work = this.#work;
		let { planes } = this;
		let top = this.#top;
		let stride = planes.stride;
		let chromaStride = stride >> 1;
		let plane = planes.y;
		let target = y * 16 * stride + x * 16;
		for (let row = 0; row < 16; row++) {
			let from = Y_OFFSET + row * STRIDE;
			for (let index = 0; index < 16; index++) plane[target + index] = work[from + index] as number;
			target += stride;
		}
		let u = planes.u;
		let v = planes.v;
		target = y * 8 * chromaStride + x * 8;
		for (let row = 0; row < 8; row++) {
			let fromU = U_OFFSET + row * STRIDE;
			let fromV = V_OFFSET + row * STRIDE;
			for (let index = 0; index < 8; index++) {
				u[target + index] = work[fromU + index] as number;
				v[target + index] = work[fromV + index] as number;
			}
			target += chromaStride;
		}
		let at = x * 32;
		for (let index = 0; index < 16; index++)
			top[at + index] = work[Y_OFFSET + 15 * STRIDE + index] as number;
		for (let index = 0; index < 8; index++) {
			top[at + 16 + index] = work[U_OFFSET + 7 * STRIDE + index] as number;
			top[at + 24 + index] = work[V_OFFSET + 7 * STRIDE + index] as number;
		}
	}

	/** Runs the loop filter over macroblock row `y`, left to right. */
	#filterRow(y: number) {
		let strengths = this.#strengths as FilterStrength[];
		let modes = this.#modes;
		let { planes } = this;
		let stride = planes.stride;
		let chromaStride = stride >> 1;
		let simple = this.header.filter.simple;
		for (let x = 0; x < this.columns; x++) {
			let strength = strengths[
				(modes.segment[x] as number) * 2 + (modes.split[x] as number)
			] as FilterStrength;
			let limit = strength.limit;
			if (limit === 0) continue;
			let inner = this.#inner[x] === 1;
			let origin = y * 16 * stride + x * 16;
			if (simple) {
				let plane = planes.y;
				if (x > 0) simpleEdge(plane, origin, 1, stride, 16, limit + 4);
				if (inner)
					for (let i = 4; i < 16; i += 4) simpleEdge(plane, origin + i, 1, stride, 16, limit);
				if (y > 0) simpleEdge(plane, origin, stride, 1, 16, limit + 4);
				if (inner)
					for (let i = 4; i < 16; i += 4)
						simpleEdge(plane, origin + i * stride, stride, 1, 16, limit);
				continue;
			}
			let chroma = y * 8 * chromaStride + x * 8;
			filterPlane(planes.y, origin, stride, 16, strength, x, y, inner);
			filterPlane(planes.u, chroma, chromaStride, 8, strength, x, y, inner);
			filterPlane(planes.v, chroma, chromaStride, 8, strength, x, y, inner);
		}
	}

	/**
	 * Converts the output rows the decoded macroblock rows have made final. Filtering the next
	 * row moves up to three pixels above its edge, in luma and in chroma, and fancy upsampling
	 * reads the chroma row below, so rows end four luma rows short of the last decoded one.
	 */
	#convert() {
		let height = this.header.height;
		let to = height;
		if (this.row < this.rows) to = Math.min(height, this.row * 16 - 7);
		if (to < height && this.ready > 0 && (to & 1) === 0) to -= 1;
		if (to <= this.ready) return;
		convertRows(this.planes, this.#pixels, this.ready, to);
		this.ready = to;
	}
}

/**
 * Checks a frame tag's size against its first partition: every macroblock spends more than one
 * bit of it on modes, so a frame far larger than its data fails before its pixels are allocated.
 */
export function checkFrameSize(tag: FrameTag): ImageError | undefined {
	let { width, height } = tag;
	if (width * height > MAX_PIXELS)
		return unsupported(`${width}×${height} exceeds ${MAX_PIXELS} pixels`);
	let macroblocks = ((width + 15) >> 4) * ((height + 15) >> 4);
	if (macroblocks > 8 * (tag.partitionSize + 2)) {
		return truncated(`VP8 first partition is too short for ${macroblocks} macroblocks`);
	}
	return undefined;
}

/** Decodes a complete `VP8 ` chunk payload into straight RGBA, opaque, in slices. */
export async function decodeLossy(
	data: Uint8Array,
	slicer: Slicer,
): Promise<Result<{ width: number; height: number; data: Uint8ClampedArray }, ImageError>> {
	let tag = readFrameTag(data);
	if (isFailure(tag)) return tag;
	let problem = checkFrameSize(tag.data);
	if (problem) return failure(problem);
	let header = readFrameHeader(data, 0, data.length, data.length);
	if (isFailure(header)) return header;
	let lossy = new LossyDecoder(header.data);
	while (lossy.row < lossy.rows) {
		let error = lossy.decodeRow();
		if (error) return failure(error);
		if (slicer.due(header.data.width * 16)) {
			let resumed = await slicer.yield();
			if (isFailure(resumed)) return resumed;
		}
	}
	return success({ width: lossy.header.width, height: lossy.header.height, data: lossy.out });
}

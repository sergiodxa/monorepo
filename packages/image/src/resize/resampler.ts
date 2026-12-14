/**
 * The resize core: a synchronous function of rows that takes source rows top to bottom, filters
 * each horizontally into a ring of premultiplied rows only as deep as the vertical filter, and
 * writes every output row as soon as its window is complete. Holds no source rows of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Plan } from "./plan.js";

import { WEIGHT_BITS, WEIGHT_ONE } from "./weights.js";

/** Added before the horizontal pass's shift, so it rounds to nearest. */
const HALF_WEIGHT = WEIGHT_ONE >> 1;

/**
 * Turns a vertical sum of an alpha channel back into a byte: a premultiplied row stores alpha
 * as `a × 255`, and the vertical weights add {@link WEIGHT_BITS} bits.
 */
const ALPHA_SCALE = 1 / (255 * WEIGHT_ONE);

/** Whether this machine stores a 32-bit word's low byte first, as every common CPU does. */
const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

/**
 * Streams one resize: {@link Resampler.push} each source row in order, and output rows appear
 * in `output` from the top, {@link Resampler.rows} of them so far. Every sum stays within 32
 * bits (the sharpest kernel's largest reaches 0.8 × 2³¹), so the loops run on `Math.imul`.
 */
export class Resampler {
	/** Output rows written so far, from the top. */
	rows = 0;
	/** The output width, for a caller weighing how much work a push did. */
	readonly width: number;
	#plan: Plan;
	#output: Uint8ClampedArray;
	/** Source rows pushed so far. */
	#received = 0;
	/** The ring of horizontally filtered rows, `depth` rows of `width * 4` values. */
	#ring: Int32Array;
	/** Whether each ring row came from a fully opaque source row. */
	#opaque: Uint8Array;
	#depth: number;
	/** Where each row of the current vertical window starts in the ring. */
	#rowOffsets: Int32Array;
	/** The current vertical window's weights, copied out of the table. */
	#rowWeights: Int32Array;
	#premultiplied: Uint16Array;
	/** One source row of aligned words, for rows whose bytes cannot be viewed as words. */
	#scratch: Uint32Array;
	/** The buffer the word view covers, so a run over one buffer makes one view. */
	#wordSource: ArrayBufferLike | undefined;
	#wordView: Uint32Array = new Uint32Array(0);
	#firstRow: number;
	#lastRow: number;

	/**
	 * Prepares the buffers for `plan`, all allocated here so pushing allocates nothing.
	 *
	 * @param output - `plan.width * plan.height * 4` bytes the output rows are written into
	 */
	constructor(plan: Plan, output: Uint8ClampedArray) {
		this.#plan = plan;
		this.#output = output;
		this.width = plan.width;
		let rowLength = plan.width * 4;
		this.#depth = plan.copy ? 0 : plan.y.stride;
		this.#ring = new Int32Array(this.#depth * rowLength);
		this.#opaque = new Uint8Array(this.#depth);
		this.#rowOffsets = new Int32Array(this.#depth);
		this.#rowWeights = new Int32Array(this.#depth);
		this.#premultiplied = new Uint16Array(plan.copy ? 0 : plan.sourceWidth * 4);
		this.#scratch = new Uint32Array(plan.copy ? 0 : plan.sourceWidth);
		let { starts, counts } = plan.y;
		this.#firstRow = starts[0] as number;
		this.#lastRow = (starts[plan.height - 1] as number) + (counts[plan.height - 1] as number) - 1;
	}

	/**
	 * Takes the next source row, `sourceWidth * 4` straight RGBA bytes from `offset` in `data`,
	 * and writes every output row it completes.
	 */
	push(data: Uint8ClampedArray, offset: number): void {
		let row = this.#received++;
		let plan = this.#plan;
		if (plan.copy) {
			let length = plan.width * 4;
			this.#output.set(data.subarray(offset, offset + length), row * length);
			this.rows = row + 1;
			return;
		}
		if (row < this.#firstRow || row > this.#lastRow) return;
		this.#horizontal(data, offset, row % this.#depth);
		let { starts, counts } = plan.y;
		while (this.rows < plan.height) {
			let end = (starts[this.rows] as number) + (counts[this.rows] as number);
			if (end > this.#received) break;
			this.#vertical(this.rows);
			this.rows++;
		}
	}

	/**
	 * Filters one source row across into ring slot `slot`, premultiplied, at the scale of
	 * `channel × alpha` (one is 65 025). An opaque row skips premultiplying: scaling its sums by
	 * 255 afterwards gives the same integers.
	 */
	#horizontal(data: Uint8ClampedArray, offset: number, slot: number): void {
		let { width, sourceWidth } = this.#plan;
		let { starts, counts, weights, stride } = this.#plan.x;
		let ring = this.#ring;
		let base = slot * width * 4;
		let opaque = isOpaque(data, offset, sourceWidth);
		this.#opaque[slot] = opaque ? 1 : 0;
		if (opaque) {
			let pixels = this.#words(data, offset);
			let first = pixels === this.#scratch ? 0 : (data.byteOffset + offset) >> 2;
			for (let x = 0, target = base; x < width; x++, target += 4) {
				let source = first + (starts[x] as number);
				let count = counts[x] as number;
				let tap = x * stride;
				let r = 0;
				let g = 0;
				let b = 0;
				for (let end = tap + count; tap < end; tap++, source++) {
					let weight = weights[tap] as number;
					let pixel = pixels[source] as number;
					r = (r + Math.imul(weight, pixel & 255)) | 0;
					g = (g + Math.imul(weight, (pixel >>> 8) & 255)) | 0;
					b = (b + Math.imul(weight, (pixel >>> 16) & 255)) | 0;
				}
				ring[target] = (Math.imul(r, 255) + HALF_WEIGHT) >> WEIGHT_BITS;
				ring[target + 1] = (Math.imul(g, 255) + HALF_WEIGHT) >> WEIGHT_BITS;
				ring[target + 2] = (Math.imul(b, 255) + HALF_WEIGHT) >> WEIGHT_BITS;
				ring[target + 3] = 65_025;
			}
			return;
		}
		let premultiplied = this.#premultiplied;
		for (let pixel = 0, source = offset; pixel < sourceWidth * 4; pixel += 4, source += 4) {
			let alpha = data[source + 3] as number;
			premultiplied[pixel] = (data[source] as number) * alpha;
			premultiplied[pixel + 1] = (data[source + 1] as number) * alpha;
			premultiplied[pixel + 2] = (data[source + 2] as number) * alpha;
			premultiplied[pixel + 3] = alpha * 255;
		}
		for (let x = 0, target = base; x < width; x++, target += 4) {
			let source = (starts[x] as number) * 4;
			let count = counts[x] as number;
			let tap = x * stride;
			let r = 0;
			let g = 0;
			let b = 0;
			let a = 0;
			for (let end = tap + count; tap < end; tap++, source += 4) {
				let weight = weights[tap] as number;
				r = (r + Math.imul(weight, premultiplied[source] as number)) | 0;
				g = (g + Math.imul(weight, premultiplied[source + 1] as number)) | 0;
				b = (b + Math.imul(weight, premultiplied[source + 2] as number)) | 0;
				a = (a + Math.imul(weight, premultiplied[source + 3] as number)) | 0;
			}
			ring[target] = (r + HALF_WEIGHT) >> WEIGHT_BITS;
			ring[target + 1] = (g + HALF_WEIGHT) >> WEIGHT_BITS;
			ring[target + 2] = (b + HALF_WEIGHT) >> WEIGHT_BITS;
			ring[target + 3] = (a + HALF_WEIGHT) >> WEIGHT_BITS;
		}
	}

	/**
	 * The row's pixels as little-endian 32-bit words, red in the low byte, so the opaque loop
	 * loads each pixel once: a view of `data`'s whole buffer when it is aligned, which the
	 * caller indexes from `byteOffset`, otherwise the row copied into an aligned scratch row.
	 */
	#words(data: Uint8ClampedArray, offset: number): Uint32Array {
		if ((data.byteOffset & 3) === 0 && LITTLE_ENDIAN) {
			if (this.#wordSource !== data.buffer) {
				this.#wordSource = data.buffer;
				this.#wordView = new Uint32Array(data.buffer, 0, data.buffer.byteLength >> 2);
			}
			return this.#wordView;
		}
		let length = this.#plan.sourceWidth * 4;
		let bytes = new Uint8Array(this.#scratch.buffer);
		bytes.set(data.subarray(offset, offset + length));
		if (!LITTLE_ENDIAN) {
			for (let index = 0; index < length; index += 4) {
				let pixel = bytes[index] as number;
				bytes[index] = bytes[index + 3] as number;
				bytes[index + 3] = pixel;
				pixel = bytes[index + 1] as number;
				bytes[index + 1] = bytes[index + 2] as number;
				bytes[index + 2] = pixel;
			}
		}
		return this.#scratch;
	}

	/**
	 * Sums output row `y`'s window of ring rows pixel by pixel and writes it straight: colour
	 * divided by alpha, so a transparent neighbour lends no darkness to an edge. The output
	 * array rounds and clamps each value as it is stored.
	 */
	#vertical(y: number): void {
		let { width } = this.#plan;
		let { starts, counts, weights, stride } = this.#plan.y;
		let rowLength = width * 4;
		let ring = this.#ring;
		let depth = this.#depth;
		let first = starts[y] as number;
		let count = counts[y] as number;
		let rows = this.#rowOffsets;
		let taps = this.#rowWeights;
		let opaque = true;
		for (let tap = 0; tap < count; tap++) {
			let slot = (first + tap) % depth;
			if (this.#opaque[slot] === 0) opaque = false;
			rows[tap] = slot * rowLength;
			taps[tap] = weights[y * stride + tap] as number;
		}
		let output = this.#output;
		let target = y * rowLength;
		if (opaque) {
			for (let index = 0; index < rowLength; index += 4, target += 4) {
				let r = 0;
				let g = 0;
				let b = 0;
				for (let tap = 0; tap < count; tap++) {
					let weight = taps[tap] as number;
					let source = (rows[tap] as number) + index;
					r = (r + Math.imul(weight, ring[source] as number)) | 0;
					g = (g + Math.imul(weight, ring[source + 1] as number)) | 0;
					b = (b + Math.imul(weight, ring[source + 2] as number)) | 0;
				}
				output[target] = r * ALPHA_SCALE;
				output[target + 1] = g * ALPHA_SCALE;
				output[target + 2] = b * ALPHA_SCALE;
				output[target + 3] = 255;
			}
			return;
		}
		for (let index = 0; index < rowLength; index += 4, target += 4) {
			let r = 0;
			let g = 0;
			let b = 0;
			let alpha = 0;
			for (let tap = 0; tap < count; tap++) {
				let weight = taps[tap] as number;
				let source = (rows[tap] as number) + index;
				r = (r + Math.imul(weight, ring[source] as number)) | 0;
				g = (g + Math.imul(weight, ring[source + 1] as number)) | 0;
				b = (b + Math.imul(weight, ring[source + 2] as number)) | 0;
				alpha = (alpha + Math.imul(weight, ring[source + 3] as number)) | 0;
			}
			if (alpha <= 0) {
				output[target] = 0;
				output[target + 1] = 0;
				output[target + 2] = 0;
				output[target + 3] = 0;
				continue;
			}
			let unpremultiply = 255 / alpha;
			output[target] = r * unpremultiply;
			output[target + 1] = g * unpremultiply;
			output[target + 2] = b * unpremultiply;
			output[target + 3] = alpha * ALPHA_SCALE;
		}
	}
}

/** Whether every pixel of the row at `offset` is fully opaque. */
function isOpaque(data: Uint8ClampedArray, offset: number, width: number): boolean {
	for (let index = offset + 3, end = offset + width * 4; index < end; index += 4) {
		if (data[index] !== 255) return false;
	}
	return true;
}

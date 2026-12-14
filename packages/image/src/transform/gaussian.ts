/**
 * A streaming Gaussian blur of premultiplied RGBA rows: each row is blurred horizontally as it
 * arrives, and rings of rows only as deep as the vertical filter yield each output row once
 * the rows below it are in. Small sigmas use the sampled kernel, larger ones three extended
 * box filters, whose cost per pixel stays the same however wide the blur.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The largest sigma blurred with the sampled kernel; above it, three extended box filters
 * cost less per pixel than the kernel's `6σ + 1` taps.
 */
const MAX_KERNEL_SIGMA = 2;

/**
 * Receives each blurred row in order, valid until the next call: premultiplied RGBA floats,
 * or RGB floats when the blur was told every pixel is opaque.
 */
export type BlurredRow = (y: number, row: Float64Array) => void;

/**
 * Blurs rows pushed top to bottom and hands each blurred row to `emit` as soon as the rows it
 * depends on are in. Beyond the edges the image continues with its outermost pixels, as if
 * the blur ran over that larger image. Allocates nothing per row.
 */
export class GaussianRows {
	/** Floats per pixel in the rows emitted: 3 for an opaque image, whose alpha is skipped. */
	readonly channels: 3 | 4;
	#width: number;
	/** Pixels of edge continued on each side of a row before the horizontal passes. */
	#padding: number;
	#front: Float64Array;
	#back: Float64Array;
	#box: ExtendedBox | undefined;
	#weights: Float64Array | undefined;
	#vertical: VerticalPass;

	/**
	 * @param width - Pixels per row
	 * @param height - Rows in the image
	 * @param sigma - The Gaussian's standard deviation in pixels, above 0
	 * @param emit - Receives each blurred row
	 * @param opaque - Every pixel's alpha is 255, so only red, green and blue are blurred
	 */
	constructor(width: number, height: number, sigma: number, emit: BlurredRow, opaque = false) {
		this.#width = width;
		let channels: 3 | 4 = opaque ? 3 : 4;
		this.channels = channels;
		let length = width * channels;
		let last = height - 1;
		if (sigma <= MAX_KERNEL_SIGMA) {
			let weights = kernel(sigma);
			let radius = (weights.length - 1) / 2;
			this.#weights = weights;
			this.#padding = radius;
			this.#vertical = new KernelPass(length, [0, last], weights, emit);
		} else {
			let box = extendedBox((sigma * sigma) / 3);
			let reach = box.radius + 1;
			this.#box = box;
			this.#padding = reach * 3;
			let third = new BoxPass(length, [-reach, last + reach], [0, last], box, emit);
			let second = new BoxPass(
				length,
				[-2 * reach, last + 2 * reach],
				[-reach, last + reach],
				box,
				third,
			);
			this.#vertical = new BoxPass(length, [0, last], [-2 * reach, last + 2 * reach], box, second);
		}
		this.#front = new Float64Array((width + this.#padding * 2) * channels);
		this.#back = new Float64Array(this.#front.length);
	}

	/** Takes the next row, `width` straight RGBA pixels at `data[offset]`. */
	push(data: Uint8ClampedArray, offset: number): void {
		let width = this.#width;
		let padding = this.#padding;
		let front = this.#front;
		let channels = this.channels;
		if (channels === 3) copyColor(data, offset, front, padding * 3, width);
		else premultiply(data, offset, front, padding * 4, width);
		repeatEdges(front, padding, width, channels);
		let slot = this.#vertical.slot();
		let box = this.#box;
		if (box) {
			let reach = box.radius + 1;
			let back = this.#back;
			let row = { padding, channels };
			boxRow(front, back, row, -2 * reach, width + 4 * reach, padding, box);
			boxRow(back, front, row, -reach, width + 2 * reach, padding, box);
			boxRow(front, slot, row, 0, width, 0, box);
		} else {
			convolveRow(front, slot, width * channels, channels, this.#weights as Float64Array);
		}
		this.#vertical.commit();
	}

	/** Emits the remaining rows. */
	end(): void {
		this.#vertical.end();
	}
}

/** The weights of a sampled Gaussian out to three sigmas, summing to 1. */
function kernel(sigma: number): Float64Array {
	let radius = Math.max(1, Math.ceil(sigma * 3));
	let weights = new Float64Array(radius * 2 + 1);
	let sum = 0;
	for (let k = -radius; k <= radius; k++) {
		let weight = Math.exp(-(k * k) / (2 * sigma * sigma));
		weights[k + radius] = weight;
		sum += weight;
	}
	for (let index = 0; index < weights.length; index++) {
		weights[index] = (weights[index] as number) / sum;
	}
	return weights;
}

/**
 * An extended box filter: `2r + 1` taps of weight `scale` and one tap of weight
 * `scale × fraction` beyond each end, so its variance is exact rather than rounded to the
 * nearest odd width.
 */
interface ExtendedBox {
	radius: number;
	fraction: number;
	scale: number;
}

/** The extended box whose variance is `variance`. */
function extendedBox(variance: number): ExtendedBox {
	let radius = Math.floor((Math.sqrt(12 * variance + 1) - 1) / 2);
	let width = radius * 2 + 1;
	let spare = variance - (radius * (radius + 1)) / 3;
	let fraction = (width * spare) / (2 * ((radius + 1) * (radius + 1) - variance));
	return { radius, fraction, scale: 1 / (width + 2 * fraction) };
}

/** Writes `width` pixels from `data[offset]` into `output[start]`, premultiplied by alpha. */
function premultiply(
	data: Uint8ClampedArray,
	offset: number,
	output: Float64Array,
	start: number,
	width: number,
): void {
	for (let x = 0, read = offset, write = start; x < width; x++, read += 4, write += 4) {
		let alpha = data[read + 3] as number;
		if (alpha === 255) {
			output[write] = data[read] as number;
			output[write + 1] = data[read + 1] as number;
			output[write + 2] = data[read + 2] as number;
		} else {
			let scale = alpha / 255;
			output[write] = (data[read] as number) * scale;
			output[write + 1] = (data[read + 1] as number) * scale;
			output[write + 2] = (data[read + 2] as number) * scale;
		}
		output[write + 3] = alpha;
	}
}

/** Writes the red, green and blue of `width` pixels from `data[offset]` into `output[start]`. */
function copyColor(
	data: Uint8ClampedArray,
	offset: number,
	output: Float64Array,
	start: number,
	width: number,
): void {
	for (let x = 0, read = offset, write = start; x < width; x++, read += 4, write += 3) {
		output[write] = data[read] as number;
		output[write + 1] = data[read + 1] as number;
		output[write + 2] = data[read + 2] as number;
	}
}

/** Fills the `padding` pixels on each side of a padded row with its outermost pixels. */
function repeatEdges(padded: Float64Array, padding: number, width: number, channels: number): void {
	let first = padding * channels;
	let last = (padding + width - 1) * channels;
	for (let x = 0; x < padding; x++) {
		let left = x * channels;
		let right = (padding + width + x) * channels;
		for (let channel = 0; channel < channels; channel++) {
			padded[left + channel] = padded[first + channel] as number;
			padded[right + channel] = padded[last + channel] as number;
		}
	}
}

/**
 * Convolves a row padded by the kernel's radius with `weights`, adding the two taps a weight
 * shares before multiplying, since the kernel is symmetric.
 */
function convolveRow(
	padded: Float64Array,
	output: Float64Array,
	length: number,
	channels: number,
	weights: Float64Array,
): void {
	let radius = (weights.length - 1) / 2;
	let center = radius * channels;
	let middle = weights[radius] as number;
	for (let index = 0; index < length; index++) {
		output[index] = middle * (padded[index + center] as number);
	}
	for (let k = 1; k <= radius; k++) {
		let weight = weights[radius + k] as number;
		let before = center - k * channels;
		let after = center + k * channels;
		for (let index = 0; index < length; index++) {
			let pair = (padded[index + before] as number) + (padded[index + after] as number);
			output[index] = (output[index] as number) + weight * pair;
		}
	}
}

/**
 * One extended box pass with a running sum per channel, over `count` pixels starting at
 * position `from` (negative before the row); `input` holds position `x` at pixel
 * `x + row.padding`, `output` at pixel `x + outputPadding`.
 */
function boxRow(
	input: Float64Array,
	output: Float64Array,
	row: { padding: number; channels: number },
	from: number,
	count: number,
	outputPadding: number,
	box: ExtendedBox,
): void {
	let { radius, fraction, scale } = box;
	let { padding, channels } = row;
	let outer = (radius + 1) * channels;
	let inner = radius * channels;
	for (let channel = 0; channel < channels; channel++) {
		let center = (from + padding) * channels + channel;
		let sum = 0;
		for (let k = -inner; k <= inner; k += channels) sum += input[center + k] as number;
		let write = (from + outputPadding) * channels + channel;
		for (let x = 0, read = center; x < count; x++, read += channels, write += channels) {
			let after = input[read + outer] as number;
			output[write] = scale * (sum + fraction * ((input[read - outer] as number) + after));
			sum += after - (input[read - inner] as number);
		}
	}
}

/** Where a vertical pass sends its rows: out of the blur, or into the next pass's ring. */
type Target = BlurredRow | VerticalPass;

/** The first and last row of a pass's input or output, inclusive; may reach past the image. */
type Span = [number, number];

/**
 * A vertical pass over a ring of rows: a row is written into {@link VerticalPass.slot} and
 * committed, and every output row whose window is complete goes to the next pass or out.
 * Input rows past the input span repeat its first or last row.
 */
abstract class VerticalPass {
	protected length: number;
	#input: Span;
	#output: Span;
	#lookahead: number;
	#rows: Float64Array[];
	#received = 0;
	#next: number;
	#row: Float64Array;
	#target: Target;

	/**
	 * @param length - Floats per row
	 * @param input - The rows the pass receives
	 * @param output - The rows the pass produces
	 * @param lookahead - Rows on each side of an output row it depends on
	 * @param target - The pass the output rows feed, or the function they go out through
	 */
	constructor(length: number, input: Span, output: Span, lookahead: number, target: Target) {
		this.length = length;
		this.#input = input;
		this.#output = output;
		this.#lookahead = lookahead;
		this.#next = output[0];
		let depth = lookahead * 2 + 1;
		let ring = new Float64Array(length * depth);
		this.#rows = Array.from({ length: depth }, (_, index) =>
			ring.subarray(index * length, (index + 1) * length),
		);
		this.#row = target instanceof VerticalPass ? new Float64Array(0) : new Float64Array(length);
		this.#target = target;
	}

	/** The ring row the next input row is written into. */
	slot(): Float64Array {
		return this.#rows[this.#received % this.#rows.length] as Float64Array;
	}

	/** Takes the row written into the slot and emits every output row now complete. */
	commit(): void {
		this.#received++;
		let newest = this.#input[0] + this.#received - 1;
		let last = this.#output[1];
		while (this.#next <= last && Math.min(this.#next + this.#lookahead, this.#input[1]) <= newest) {
			this.#produce();
		}
	}

	/** Emits the rows left once every input row is in, then ends the pass it feeds. */
	end(): void {
		while (this.#next <= this.#output[1]) this.#produce();
		if (this.#target instanceof VerticalPass) this.#target.end();
	}

	/** Input row `y`, held to the input span; still in the ring whenever an output needs it. */
	protected row(y: number): Float64Array {
		let [first, last] = this.#input;
		let held = Math.min(last, Math.max(first, y));
		return this.#rows[(held - first) % this.#rows.length] as Float64Array;
	}

	/** Whether `y` is the first output row, where a running sum starts. */
	protected isFirst(y: number): boolean {
		return y === this.#output[0];
	}

	/** Writes output row `y` into `output`. */
	protected abstract compute(y: number, output: Float64Array): void;

	/** Computes the next output row straight into its destination. */
	#produce(): void {
		let y = this.#next++;
		let target = this.#target;
		if (target instanceof VerticalPass) {
			this.compute(y, target.slot());
			target.commit();
		} else {
			this.compute(y, this.#row);
			target(y, this.#row);
		}
	}
}

/** The vertical pass of a sampled kernel. */
class KernelPass extends VerticalPass {
	#weights: Float64Array;
	#radius: number;

	/** @param weights - The kernel, `2r + 1` weights */
	constructor(length: number, rows: Span, weights: Float64Array, target: Target) {
		let radius = (weights.length - 1) / 2;
		super(length, rows, rows, radius, target);
		this.#weights = weights;
		this.#radius = radius;
	}

	/** Sums the `2r + 1` rows around `y`, each by its weight, pairing rows a weight shares. */
	protected compute(y: number, output: Float64Array): void {
		let weights = this.#weights;
		let length = this.length;
		let radius = this.#radius;
		let middle = weights[radius] as number;
		let row = this.row(y);
		for (let index = 0; index < length; index++) output[index] = middle * (row[index] as number);
		for (let k = 1; k <= radius; k++) {
			let weight = weights[radius + k] as number;
			let above = this.row(y - k);
			let below = this.row(y + k);
			for (let index = 0; index < length; index++) {
				let pair = (above[index] as number) + (below[index] as number);
				output[index] = (output[index] as number) + weight * pair;
			}
		}
	}
}

/** One vertical extended box pass, a running sum per column. */
class BoxPass extends VerticalPass {
	#box: ExtendedBox;
	#sum: Float64Array;

	/** @param box - The filter */
	constructor(length: number, input: Span, output: Span, box: ExtendedBox, target: Target) {
		super(length, input, output, box.radius + 1, target);
		this.#box = box;
		this.#sum = new Float64Array(length);
	}

	/** Moves the window's running sum down to `y` and applies the box. */
	protected compute(y: number, output: Float64Array): void {
		let { radius, fraction, scale } = this.#box;
		let sum = this.#sum;
		let length = this.length;
		if (this.isFirst(y)) {
			sum.fill(0);
			for (let k = -radius; k <= radius; k++) {
				let row = this.row(y + k);
				for (let index = 0; index < length; index++) {
					sum[index] = (sum[index] as number) + (row[index] as number);
				}
			}
		} else {
			let entering = this.row(y + radius);
			let leaving = this.row(y - radius - 1);
			for (let index = 0; index < length; index++) {
				sum[index] =
					(sum[index] as number) + (entering[index] as number) - (leaving[index] as number);
			}
		}
		let above = this.row(y - radius - 1);
		let below = this.row(y + radius + 1);
		for (let index = 0; index < length; index++) {
			let edges = (above[index] as number) + (below[index] as number);
			output[index] = scale * ((sum[index] as number) + fraction * edges);
		}
	}
}

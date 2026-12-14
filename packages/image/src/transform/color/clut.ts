/**
 * Color lookup tables and their interpolation: simplex (tetrahedral for three inputs) up to
 * three inputs, and for more, linear along the first input between two tables of one input
 * fewer, the scheme lcms2 uses, so a profile's table reads as lcms2 reads it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * A table over `grid.length` inputs of `outputs` values per node; the last input varies
 * fastest, as ICC stores it.
 */
export interface Clut {
	grid: number[];
	outputs: number;
	/** Values per step of each input. */
	strides: number[];
	data: Float32Array;
}

/** A table of `grid` nodes per input holding `data`, with the strides ICC's order implies. */
export function createClut(grid: number[], outputs: number, data: Float32Array): Clut {
	let strides = Array.from({ length: grid.length }, () => 0);
	let stride = outputs;
	for (let index = grid.length - 1; index >= 0; index--) {
		strides[index] = stride;
		stride *= grid[index] ?? 1;
	}
	return { grid, outputs, strides, data };
}

/** The nodes a table over `grid` holds. */
export function nodeCount(grid: readonly number[]): number {
	return grid.reduce((product, points) => product * points, 1);
}

/** Scratch space for {@link interpolate}, reused between calls so a pixel allocates nothing. */
export interface Scratch {
	low: Float64Array;
	high: Float64Array;
	order: Int32Array;
	fractions: Float64Array;
	offsets: Int32Array;
}

/** Scratch space for tables of up to `inputs` inputs and `outputs` outputs. */
export function createScratch(inputs: number, outputs: number): Scratch {
	return {
		low: new Float64Array(outputs * (inputs + 1)),
		high: new Float64Array(outputs * (inputs + 1)),
		order: new Int32Array(inputs),
		fractions: new Float64Array(inputs),
		offsets: new Int32Array(inputs),
	};
}

/**
 * Writes the table's value at `input` (each 0–1, clamped) into `out`.
 *
 * @param scratch - From {@link createScratch} with at least this table's inputs and outputs
 */
export function interpolate(
	clut: Clut,
	input: ArrayLike<number>,
	out: Float64Array,
	scratch: Scratch,
): void {
	interpolateFrom(clut, 0, 0, input, out, 0, scratch, 0);
}

/**
 * Interpolates inputs `first` onwards at node offset `base`, writing at `out[at]`. Recursion
 * levels keep their partial results in disjoint slices of the scratch buffers.
 */
function interpolateFrom(
	clut: Clut,
	first: number,
	base: number,
	input: ArrayLike<number>,
	out: Float64Array,
	at: number,
	scratch: Scratch,
	level: number,
): void {
	let dimensions = clut.grid.length - first;
	if (dimensions <= 3) {
		simplex(clut, first, base, input, out, at, scratch);
		return;
	}
	let points = clut.grid[first] ?? 1;
	let stride = clut.strides[first] ?? 0;
	let position = clampUnit(input[first] ?? 0) * (points - 1);
	let index = Math.min(Math.floor(position), Math.max(points - 2, 0));
	let fraction = points > 1 ? position - index : 0;
	let outputs = clut.outputs;
	let slot = level * outputs;
	interpolateFrom(
		clut,
		first + 1,
		base + index * stride,
		input,
		scratch.low,
		slot,
		scratch,
		level + 1,
	);
	if (fraction === 0) {
		for (let c = 0; c < outputs; c++) out[at + c] = scratch.low[slot + c] ?? 0;
		return;
	}
	let lowValues = scratch.low.slice(slot, slot + outputs);
	interpolateFrom(
		clut,
		first + 1,
		base + (index + 1) * stride,
		input,
		scratch.high,
		slot,
		scratch,
		level + 1,
	);
	for (let c = 0; c < outputs; c++) {
		let low = lowValues[c] ?? 0;
		out[at + c] = low + ((scratch.high[slot + c] ?? 0) - low) * fraction;
	}
}

/**
 * Simplex interpolation over inputs `first` onwards: the cell's corner, then one step along
 * each input in order of decreasing fraction, which for three inputs is tetrahedral.
 */
function simplex(
	clut: Clut,
	first: number,
	base: number,
	input: ArrayLike<number>,
	out: Float64Array,
	at: number,
	scratch: Scratch,
): void {
	let { data, outputs, grid, strides } = clut;
	let dimensions = grid.length - first;
	let corner = base;
	let { order, fractions, offsets } = scratch;
	for (let d = 0; d < dimensions; d++) {
		let points = grid[first + d] ?? 1;
		let position = clampUnit(input[first + d] ?? 0) * (points - 1);
		let index = Math.min(Math.floor(position), Math.max(points - 2, 0));
		corner += index * (strides[first + d] ?? 0);
		fractions[d] = points > 1 ? position - index : 0;
		offsets[d] = points > 1 ? (strides[first + d] ?? 0) : 0;
		order[d] = d;
	}
	for (let i = 1; i < dimensions; i++) {
		let current = order[i] ?? 0;
		let j = i - 1;
		while (j >= 0 && (fractions[order[j] ?? 0] ?? 0) < (fractions[current] ?? 0)) {
			order[j + 1] = order[j] ?? 0;
			j--;
		}
		order[j + 1] = current;
	}
	for (let c = 0; c < outputs; c++) out[at + c] = data[corner + c] ?? 0;
	let previous = corner;
	for (let step = 0; step < dimensions; step++) {
		let d = order[step] ?? 0;
		let next = previous + (offsets[d] ?? 0);
		let fraction = fractions[d] ?? 0;
		for (let c = 0; c < outputs; c++) {
			out[at + c] =
				(out[at + c] ?? 0) + ((data[next + c] ?? 0) - (data[previous + c] ?? 0)) * fraction;
		}
		previous = next;
	}
}

/** Clamps to 0–1, mapping NaN to 0. */
function clampUnit(value: number): number {
	if (!(value > 0)) return 0;
	return value > 1 ? 1 : value;
}

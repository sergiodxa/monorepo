/**
 * The five scanline filters PNG defines (None, Sub, Up, Average, Paeth), applied when
 * encoding and reversed when decoding. Each predicts a byte from its left, upper and
 * upper-left neighbours `bpp` bytes back, where `bpp` is the bytes per pixel rounded up to one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How many filter types PNG's filter method 0 defines; a byte at or past it is invalid. */
export const FILTER_COUNT = 5;

/** The row above the first one, which PNG defines as all zeros; grown to the widest row seen. */
let zeros = new Uint8Array(0);

/** `previous`, or a zero row at least `length` bytes long standing in for the row above the first. */
function above(previous: Uint8Array | undefined, length: number): Uint8Array {
	if (previous) return previous;
	if (zeros.length < length) zeros = new Uint8Array(length);
	return zeros;
}

/**
 * The Paeth predictor. The distances from `left + up - upLeft` to each neighbour reduce to
 * `|up - upLeft|`, `|left - upLeft|` and their sum's magnitude, so no estimate is formed;
 * ties go to left, then up, as the specification orders them.
 */
function paeth(left: number, up: number, upLeft: number): number {
	let vertical = up - upLeft;
	let horizontal = left - upLeft;
	let both = vertical + horizontal;
	let toLeft = vertical < 0 ? -vertical : vertical;
	let toUp = horizontal < 0 ? -horizontal : horizontal;
	let toUpLeft = both < 0 ? -both : both;
	if (toLeft <= toUp && toLeft <= toUpLeft) return left;
	if (toUp <= toUpLeft) return up;
	return upLeft;
}

/**
 * Writes `row` filtered with `type` into `out` and returns the sum of the output bytes read
 * as signed values, the cost libpng's heuristic minimizes. Each type runs its own loop, the
 * first pixel, which has no left neighbour, split out.
 */
export function filterRow(
	type: number,
	row: Uint8Array,
	previous: Uint8Array | undefined,
	bpp: number,
	out: Uint8Array,
): number {
	let length = row.length;
	let up = above(previous, length);
	let first = Math.min(bpp, length);
	let cost = 0;
	let value = 0;
	if (type === 0) {
		out.set(row);
		for (let index = 0; index < length; index++) {
			value = row[index] as number;
			cost += value < 128 ? value : 256 - value;
		}
		return cost;
	}
	for (let index = 0; index < first; index++) {
		let predicted = 0;
		if (type === 2 || type === 4) predicted = up[index] as number;
		else if (type === 3) predicted = (up[index] as number) >>> 1;
		value = ((row[index] as number) - predicted) & 0xff;
		out[index] = value;
		cost += value < 128 ? value : 256 - value;
	}
	if (type === 1) {
		for (let index = first; index < length; index++) {
			value = ((row[index] as number) - (row[index - bpp] as number)) & 0xff;
			out[index] = value;
			cost += value < 128 ? value : 256 - value;
		}
	} else if (type === 2) {
		for (let index = first; index < length; index++) {
			value = ((row[index] as number) - (up[index] as number)) & 0xff;
			out[index] = value;
			cost += value < 128 ? value : 256 - value;
		}
	} else if (type === 3) {
		for (let index = first; index < length; index++) {
			value =
				((row[index] as number) - (((row[index - bpp] as number) + (up[index] as number)) >>> 1)) &
				0xff;
			out[index] = value;
			cost += value < 128 ? value : 256 - value;
		}
	} else {
		for (let index = first; index < length; index++) {
			let predicted = paeth(
				row[index - bpp] as number,
				up[index] as number,
				up[index - bpp] as number,
			);
			value = ((row[index] as number) - predicted) & 0xff;
			out[index] = value;
			cost += value < 128 ? value : 256 - value;
		}
	}
	return cost;
}

/** Each byte's magnitude read as a signed value, the per-byte cost libpng's heuristic sums. */
const MAGNITUDE = Uint8Array.from({ length: 256 }, (_, value) =>
	value < 128 ? value : 256 - value,
);

/**
 * The filter type whose output has the lowest sum of bytes read as signed values, libpng's
 * heuristic, scored for all five types in one pass over the row so only the winner is then
 * written out. Ties go to the lower type, as trying the types in order would.
 */
export function chooseFilter(
	row: Uint8Array,
	previous: Uint8Array | undefined,
	bpp: number,
): number {
	let length = row.length;
	let up = above(previous, length);
	let first = Math.min(bpp, length);
	let none = 0;
	let sub = 0;
	let upCost = 0;
	let average = 0;
	let paethCost = 0;
	for (let index = 0; index < first; index++) {
		let current = row[index] as number;
		let top = up[index] as number;
		let fromTop = MAGNITUDE[(current - top) & 0xff] as number;
		none += MAGNITUDE[current] as number;
		sub += MAGNITUDE[current] as number;
		upCost += fromTop;
		paethCost += fromTop;
		average += MAGNITUDE[(current - (top >>> 1)) & 0xff] as number;
	}
	for (let index = first; index < length; index++) {
		let current = row[index] as number;
		let left = row[index - bpp] as number;
		let top = up[index] as number;
		let upLeft = up[index - bpp] as number;
		none += MAGNITUDE[current] as number;
		sub += MAGNITUDE[(current - left) & 0xff] as number;
		upCost += MAGNITUDE[(current - top) & 0xff] as number;
		average += MAGNITUDE[(current - ((left + top) >>> 1)) & 0xff] as number;
		let vertical = top - upLeft;
		let horizontal = left - upLeft;
		let both = vertical + horizontal;
		let toLeft = vertical < 0 ? -vertical : vertical;
		let toUp = horizontal < 0 ? -horizontal : horizontal;
		let toUpLeft = both < 0 ? -both : both;
		let predicted = upLeft;
		if (toLeft <= toUp && toLeft <= toUpLeft) predicted = left;
		else if (toUp <= toUpLeft) predicted = top;
		paethCost += MAGNITUDE[(current - predicted) & 0xff] as number;
	}
	let best = 0;
	let bestCost = none;
	if (sub < bestCost) {
		best = 1;
		bestCost = sub;
	}
	if (upCost < bestCost) {
		best = 2;
		bestCost = upCost;
	}
	if (average < bestCost) {
		best = 3;
		bestCost = average;
	}
	if (paethCost < bestCost) best = 4;
	return best;
}

/**
 * Reverses filter `type` on `row` in place, `previous` being the already reconstructed row
 * above. Returns false for a filter type PNG does not define, leaving the row untouched.
 * Each type runs its own loop; storing into a `Uint8Array` wraps every sum to a byte.
 */
export function unfilterRow(
	type: number,
	row: Uint8Array,
	previous: Uint8Array | undefined,
	bpp: number,
): boolean {
	if (type >= FILTER_COUNT) return false;
	if (type === 0) return true;
	let length = row.length;
	if (type === 1) {
		for (let index = bpp; index < length; index++) {
			row[index] = (row[index] as number) + (row[index - bpp] as number);
		}
		return true;
	}
	if (!previous) {
		unfilterFirstRow(type, row, bpp);
		return true;
	}
	let first = Math.min(bpp, length);
	if (type === 2) {
		for (let index = 0; index < length; index++) {
			row[index] = (row[index] as number) + (previous[index] as number);
		}
	} else if (type === 3) {
		for (let index = 0; index < first; index++) {
			row[index] = (row[index] as number) + ((previous[index] as number) >>> 1);
		}
		for (let index = first; index < length; index++) {
			row[index] =
				(row[index] as number) +
				(((row[index - bpp] as number) + (previous[index] as number)) >>> 1);
		}
	} else {
		for (let index = 0; index < first; index++) {
			row[index] = (row[index] as number) + (previous[index] as number);
		}
		for (let index = first; index < length; index++) {
			let left = row[index - bpp] as number;
			let up = previous[index] as number;
			let upLeft = previous[index - bpp] as number;
			let vertical = up - upLeft;
			let horizontal = left - upLeft;
			let both = vertical + horizontal;
			let toLeft = vertical < 0 ? -vertical : vertical;
			let toUp = horizontal < 0 ? -horizontal : horizontal;
			let toUpLeft = both < 0 ? -both : both;
			if (toLeft <= toUp && toLeft <= toUpLeft) row[index] = (row[index] as number) + left;
			else if (toUp <= toUpLeft) row[index] = (row[index] as number) + up;
			else row[index] = (row[index] as number) + upLeft;
		}
	}
	return true;
}

/**
 * Reverses Up, Average or Paeth on the first row of an image or pass, whose row above is
 * zeros: Up leaves the bytes as they are, Average adds half the left byte, and Paeth always
 * predicts the left byte, as Sub does.
 */
function unfilterFirstRow(type: number, row: Uint8Array, bpp: number): void {
	if (type === 2) return;
	let length = row.length;
	if (type === 3) {
		for (let index = bpp; index < length; index++) {
			row[index] = (row[index] as number) + ((row[index - bpp] as number) >>> 1);
		}
		return;
	}
	for (let index = bpp; index < length; index++) {
		row[index] = (row[index] as number) + (row[index - bpp] as number);
	}
}

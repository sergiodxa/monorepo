/**
 * Nearest-palette-entry search for quantization. Each entry keeps the other entries sorted by
 * distance to it; a search starts from a guess, such as the previous pixel's entry, and stops at
 * the first neighbour too far from the guess to be closer, so most lookups test a few entries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A palette prepared for repeated nearest-color lookups. */
export class Nearest {
	#count: number;
	#colors: Float32Array;
	/** Row `e` lists every entry by distance from entry `e`, `e` itself first. */
	#neighbours: Uint16Array;
	/** The distance (not squared) from entry `e` to each entry of its row. */
	#gaps: Float32Array;

	/** @param palette - Four values per entry, in the space queries are made in */
	constructor(palette: Float32Array, count: number) {
		this.#count = count;
		this.#colors = palette.slice(0, count * 4);
		this.#neighbours = new Uint16Array(count * count);
		this.#gaps = new Float32Array(count * count);
		let gaps = new Float32Array(count);
		let order = new Uint16Array(count);
		for (let entry = 0; entry < count; entry++) {
			for (let other = 0; other < count; other++) {
				gaps[other] = Math.sqrt(distance(palette, other, palette, entry * 4));
				order[other] = other;
			}
			order.sort((left, right) => (gaps[left] as number) - (gaps[right] as number) || left - right);
			let row = entry * count;
			for (let index = 0; index < count; index++) {
				let other = order[index] as number;
				this.#neighbours[row + index] = other;
				this.#gaps[row + index] = gaps[other] as number;
			}
		}
	}

	/**
	 * The index of the entry closest to `query[at..at+4)` by squared distance; `guess`, an entry
	 * likely to be close, only speeds the search up. An entry closer than the guess lies within
	 * twice the guess's distance of it, so the guess's neighbours past that are never tested.
	 */
	find(query: Float32Array, at: number, guess: number): number {
		let colors = this.#colors;
		let start = distance(colors, guess, query, at);
		let limit = 2 * Math.sqrt(start);
		let best = guess;
		let bestDistance = start;
		let row = guess * this.#count;
		for (let index = 1; index < this.#count; index++) {
			if ((this.#gaps[row + index] as number) > limit) break;
			let other = this.#neighbours[row + index] as number;
			let found = distance(colors, other, query, at);
			if (found < bestDistance || (found === bestDistance && other < best)) {
				bestDistance = found;
				best = other;
			}
		}
		return best;
	}
}

/** The squared distance from entry `entry` of `colors` to the four values at `at` in `query`. */
function distance(colors: Float32Array, entry: number, query: Float32Array, at: number): number {
	let from = entry * 4;
	let d0 = (colors[from] as number) - (query[at] as number);
	let d1 = (colors[from + 1] as number) - (query[at + 1] as number);
	let d2 = (colors[from + 2] as number) - (query[at + 2] as number);
	let d3 = (colors[from + 3] as number) - (query[at + 3] as number);
	return d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3;
}

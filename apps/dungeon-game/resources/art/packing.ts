/**
 * Keeps a drawing in a tenth of its size, as runs of equal pixels and the list of its colors, which suits
 * art of few flat colors. It is what lets the page hold every drawing twice without a second set of pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pixels } from "./sprite";

/** The longest run that fits in its number; a longer one goes on in the next. */
const LONGEST = 0xffff;

/** A drawing in little room. */
export interface Packed {
	width: number;
	height: number;
	/** Its colors, four bytes each, in the order they appear. */
	colors: Uint32Array;
	/** The color of each run, by its place in the list. */
	inks: Uint16Array | Uint32Array;
	/** How many pixels each run covers. */
	lengths: Uint16Array;
}

/** The pixels as one number each, over the same memory. */
function wordsOf({ data }: Pick<Pixels, "data">): Uint32Array {
	return new Uint32Array(data.buffer, data.byteOffset, data.byteLength / 4);
}

/** Packs a drawing. */
export function pack({ data, height, width }: Pixels): Packed {
	let words = wordsOf({ data });
	let colors = new Map<number, number>();
	let inks: number[] = [];
	let lengths: number[] = [];
	for (let start = 0; start < words.length;) {
		let word = words[start]!;
		let end = start + 1;
		while (end < words.length && words[end] === word && end - start < LONGEST) end++;
		let ink = colors.get(word);
		if (ink === undefined) {
			ink = colors.size;
			colors.set(word, ink);
		}
		inks.push(ink);
		lengths.push(end - start);
		start = end;
	}
	return {
		width,
		height,
		colors: Uint32Array.from(colors.keys()),
		inks: colors.size > LONGEST ? Uint32Array.from(inks) : Uint16Array.from(inks),
		lengths: Uint16Array.from(lengths),
	};
}

/** Gives back the very pixels that were packed. */
export function unpack({ colors, height, inks, lengths, width }: Packed): Pixels {
	let data = new Uint8ClampedArray(width * height * 4);
	let words = wordsOf({ data });
	let start = 0;
	for (let [run, length] of lengths.entries()) {
		words.fill(colors[inks[run]!]!, start, start + length);
		start += length;
	}
	return { data, width, height };
}

/**
 * Gets drawings ready to leave this thread: packs each one, so the page that gets it does not have to, and
 * returns the memory to hand over, which moves without a copy.
 */
export function handOver(drawings: ReadonlyArray<Pixels>): ArrayBufferLike[] {
	return drawings.flatMap((drawing) => {
		let packed = pack(drawing);
		drawing.packed = packed;
		return [drawing.data, packed.colors, packed.inks, packed.lengths].map(({ buffer }) => buffer);
	});
}

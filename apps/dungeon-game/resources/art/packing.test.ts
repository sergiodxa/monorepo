/**
 * Packed drawings come back pixel by pixel, whatever their runs and however many colors they have.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Pixels } from "./sprite";

import { handOver, pack, unpack } from "./packing";

/** A drawing with the color of each pixel as one number. */
function drawing(width: number, words: ReadonlyArray<number>): Pixels {
	let data = new Uint8ClampedArray(Uint32Array.from(words).buffer);
	return { data, width, height: words.length / width };
}

test("gives back the same pixels, clear ones and faint ones included", () => {
	let pixels = drawing(4, [0, 0, 0xff112233, 0xff112233, 0xff112233, 0x01020304, 0, 0xff112233]);
	let packed = pack(pixels);
	expect(packed.colors).toHaveLength(3);
	expect([...packed.lengths]).toEqual([2, 3, 1, 1, 1]);
	expect(unpack(packed)).toEqual(pixels);
});

test("splits a run that is longer than its number can tell", () => {
	let pixels = drawing(
		400,
		Array.from({ length: 160_000 }, () => 0xff0000ff),
	);
	let packed = pack(pixels);
	expect([...packed.lengths]).toEqual([65_535, 65_535, 28_930]);
	expect(unpack(packed)).toEqual(pixels);
});

test("keeps a picture where every pixel has a color of its own", () => {
	let pixels = drawing(
		300,
		Array.from({ length: 90_000 }, (_, index) => index * 47_000),
	);
	expect(unpack(pack(pixels))).toEqual(pixels);
});

test("takes nothing for a picture without pixels", () => {
	let pixels = drawing(1, []);
	expect(unpack(pack(pixels))).toEqual(pixels);
});

test("hands a drawing over with its packed copy, leaving nothing of it on the thread it left", () => {
	let first = drawing(2, [1, 1, 2, 3]);
	let expected = drawing(2, [1, 1, 2, 3]).data;
	let arrived = structuredClone(first, { transfer: handOver([first]) as ArrayBuffer[] });

	expect(first.data).toHaveLength(0);
	expect(first.packed?.lengths).toHaveLength(0);
	expect(arrived.data).toEqual(expected);
	expect(unpack(arrived.packed!).data).toEqual(expected);
});

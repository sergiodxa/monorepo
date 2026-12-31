/**
 * Reads what is on a bitmap as the tests ask for it: the paint of each pixel, the keys it was written with, and
 * whether it is whole. The tests of every sheet share one meaning of a whole tile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { expect } from "vitest";

import { TILE } from "~/resources/art/sketch";

/** The color name of every pixel, row by row, or null where it is empty. */
function namesOf(bitmap: Bitmap<any, any>): Array<string | null> {
	return Array.from({ length: bitmap.width * bitmap.height }, (_, index) =>
		bitmap.get(index % bitmap.width, Math.floor(index / bitmap.width)),
	);
}

/** The paint of every pixel, row by row, or null where it is empty. */
export function paintsOf(bitmap: Bitmap<any, any>): Array<string | null> {
	let { colors } = bitmap;
	return namesOf(bitmap).map((name) => (name === null ? null : colors[name]!));
}

/** The keys of a palette some bitmaps use. */
export function keysOn(...bitmaps: ReadonlyArray<Bitmap>): Set<string> {
	let names = bitmaps.flatMap(namesOf).filter((name) => name !== null);
	return new Set(names.map((name) => name.replace(/^key /, "")));
}

/** Expects a bitmap of a size, a tile unless told, with a color for everything on it. */
export function expectWhole(
	bitmap: Bitmap<any, any>,
	name = "",
	size: { width: number; height: number } = { width: TILE, height: TILE },
): void {
	expect({ width: bitmap.width, height: bitmap.height }, name).toEqual(size);
	let uncolored = paintsOf(bitmap).filter(
		(paint) => paint !== null && !/^#([\da-f]{6}|[\da-f]{8})$/.test(paint),
	);
	expect(uncolored, name).toEqual([]);
}

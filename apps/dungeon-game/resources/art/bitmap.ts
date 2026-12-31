/**
 * Takes drawings written as rows of palette keys to bitmaps, and bitmaps to where the game still reads rows, so each
 * drawing can move before whatever puts it together does. It works on plain values, on any thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

import { DETAIL } from "./sprite";

/** The color of a bitmap each key stands for, one letter each. */
export type Keys<Color extends string = string> = Readonly<Record<string, Color>>;

/** The rows of a bitmap, with a dot for each empty pixel. */
export function rowsOf<Color extends string>(
	bitmap: Bitmap<Color, any>,
	keys: Keys<Color>,
): string[] {
	let letters = new Map(Object.entries(keys).map(([key, color]) => [color, key]));
	return Array.from({ length: bitmap.height }, (_row, y) =>
		Array.from({ length: bitmap.width }, (_key, x) => {
			let color = bitmap.get(x, y);
			return color === null ? "." : letters.get(color)!;
		}).join(""),
	);
}

/** The colors a bitmap wears, by their keys. */
export function colorsOf<Color extends string>(
	{ colors }: Bitmap<Color, any>,
	keys: Keys<Color>,
): Palette {
	return Object.fromEntries(Object.entries(keys).map(([key, color]) => [key, colors[color]]));
}

/** What a bitmap reads the rows of a palette with. */
export interface Reader {
	palettes: { default: Record<string, string> };
	keys: Record<string, string>;
}

/** The reader of each palette, so the drawings that share one also share its colors once worked out. */
const READERS = new WeakMap<Palette, Reader>();

/** What reads the rows of a palette. A color is named after its key, with a word before it since a digit alone cannot name one. */
export function readerOf(palette: Palette): Reader {
	let known = READERS.get(palette);
	if (known !== undefined) return known;
	let named = Object.entries<string | undefined>(palette)
		.filter((entry): entry is [string, string] => entry[1] !== undefined)
		.map(([key, color]) => [key, `key ${key}`, color] as const);
	let reader = {
		palettes: { default: Object.fromEntries(named.map(([, name, color]) => [name, color])) },
		keys: Object.fromEntries(named.map(([key, name]) => [key, name])),
	};
	READERS.set(palette, reader);
	return reader;
}

/** A drawing written as rows as a bitmap of the same size, with its colors named after their keys. */
export function bitmapOf({ grid, palette }: Pick<Drawing, "grid" | "palette">): Bitmap {
	return Bitmap.parse(grid, readerOf(palette)) as unknown as Bitmap;
}

/** The rows of each piece set in a larger drawing, by their keys and worked out once. */
const KEYED = new WeakMap<Bitmap<any, any>, Grid>();

/** The rows of a bitmap with the key each color was read by, to set it in a drawing that uses the same keys. */
export function keysOf(bitmap: Bitmap<any, any>): Grid {
	let known = KEYED.get(bitmap);
	if (known === undefined) {
		let names = Object.keys(bitmap.colors);
		known = rowsOf(
			bitmap,
			Object.fromEntries(names.map((name) => [Array.from(name).at(-1)!, name])),
		);
		KEYED.set(bitmap, known);
	}
	return known;
}

/** The rows of each bitmap that something still reads key by key, worked out once. */
const WRITTEN = new WeakMap<Bitmap<any, any>, Drawing>();

/** A bitmap whose colors are named by one letter each, as the rows and the palette they write. */
export function writtenOf(bitmap: Bitmap<any, any>): Drawing {
	let known = WRITTEN.get(bitmap);
	if (known === undefined) {
		let keys = Object.fromEntries(Object.keys(bitmap.colors).map((name) => [name, name]));
		known = { grid: rowsOf(bitmap, keys), palette: colorsOf(bitmap, keys) };
		WRITTEN.set(bitmap, known);
	}
	return known;
}

/** A bitmap to show. */
export interface Plate {
	bitmap: Bitmap<any, any>;
	/** Set when the bitmap already has two pixels for each unit; any other is enlarged to match. */
	detail?: 2;
}

export type Art = Plate;

/** The bitmap of something to show, whichever way it is written. */
export function flatOf(art: Art): Bitmap<any, any> {
	return art.bitmap;
}

/** The bitmap of something to show, with two pixels for each unit of the game. */
export function detailedOf(art: Art): Bitmap<any, any> {
	return art.detail === DETAIL ? flatOf(art) : flatOf(art).scale(DETAIL);
}

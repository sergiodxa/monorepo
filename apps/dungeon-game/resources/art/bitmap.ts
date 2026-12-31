/**
 * Takes drawings written as rows of palette keys to bitmaps, and bitmaps to where the game still reads rows, so each
 * drawing can move before whatever puts it together does. It works on plain values, on any thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Drawing } from "./item";
import type { Palette } from "./sprite";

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
interface Reader {
	palettes: { default: Record<string, string> };
	keys: Record<string, string>;
}

/** The reader of each palette, so the drawings that share one also share its colors once worked out. */
const READERS = new WeakMap<Palette, Reader>();

/** What reads the rows of a palette. A color is named after its key, with a word before it since a digit alone cannot name one. */
function readerOf(palette: Palette): Reader {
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

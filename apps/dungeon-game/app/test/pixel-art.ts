/**
 * Turns a drawing of the game into a bitmap of `@sdxc/pixel-art` and compares both to the last byte,
 * so the tests of each kind of art share one meaning of "the same" and run beside each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Sprite } from "@sdxc/pixel-art";

import { Bitmap } from "@sdxc/pixel-art";
import { unwrap } from "@sdxc/result";
import { expect } from "vitest";

import type { Art, Plate } from "~/resources/art/bitmap";
import type { Drawing } from "~/resources/art/item";
import type { Palette, Pixels } from "~/resources/art/sprite";

import { colorsOf, flatOf, rowsOf } from "~/resources/art/bitmap";
import { paintGrid } from "~/resources/art/imprint";

/** What a picture needs to be compared: its rows and its colors. */
export type Flat = Pick<Drawing, "grid" | "palette">;

/** Whatever the game shows as rows and colors, with a key of its own for each color of a bitmap. */
export function writtenOf(art: Art): Flat {
	let bitmap = flatOf(art);
	let names = Object.keys(bitmap.colors);
	let keys = Object.fromEntries(
		names.map((name, index) => [String.fromCodePoint(0x100 + index), name]),
	);
	return { grid: rowsOf(bitmap, keys), palette: colorsOf(bitmap, keys) };
}

/** The name a key gets as a color, since a digit alone cannot be one. */
function named(key: string): string {
	return `key ${key}`;
}

/** The palettes already turned into names, so drawings that share one go on sharing it. */
const KNOWN = new WeakMap<Palette, { default: Record<string, string> }>();

/** A palette of the game as the package takes it. */
function palettesOf(palette: Palette): { default: Record<string, string> } {
	let known = KNOWN.get(palette);
	if (known !== undefined) return known;
	let entries = Object.entries<string | undefined>(palette).filter(
		([, color]) => color !== undefined,
	);
	let colors = Object.fromEntries(entries.map(([key, color]) => [named(key), color as string]));
	let palettes = { default: colors };
	KNOWN.set(palette, palettes);
	return palettes;
}

/** A drawing of the game as a bitmap. */
export function bitmapOf({ grid, palette }: Flat): Bitmap {
	let palettes = palettesOf(palette);
	let keys = Object.fromEntries(
		Object.keys(palettes.default).map((name) => [name.slice(-1), name] as const),
	);
	return Bitmap.parse(grid, { palettes, keys }) as unknown as Bitmap;
}

/** A bitmap as rows of keys, one made for each of its colors, for what checks or paints it key by key. */
export function flatten(bitmap: Bitmap<any, any>): Flat {
	let names = Object.keys(bitmap.colors);
	let keys = Object.fromEntries(
		names.map((name, index) => [String.fromCodePoint(0xe000 + index), name]),
	);
	return { grid: rowsOf(bitmap, keys), palette: colorsOf(bitmap, keys) };
}

/** The frames of a sprite, in order. */
export function framesOf(sprite: Sprite<any, any, any, any>): Plate[] {
	return Array.from(sprite, ([, bitmap]) => ({ bitmap }));
}

/** Whether two pictures are the same to the last byte. */
export function isSame(one: Pixels, other: Pixels): boolean {
	if (one.width !== other.width || one.height !== other.height) return false;
	return Buffer.from(one.data.buffer).equals(Buffer.from(other.data.buffer));
}

/** Compares each drawing straight, and read back from what a server would send. */
export function expectTheSame(drawings: ReadonlyArray<Flat>): void {
	expect(drawings.length).toBeGreaterThan(0);
	for (let drawing of drawings) {
		let bitmap = bitmapOf(drawing);
		let painted = paintGrid(drawing);
		expect(isSame(bitmap.toImage(), painted)).toBe(true);
		let sent = JSON.parse(JSON.stringify(bitmap)) as unknown;
		expect(isSame(unwrap(Bitmap.fromJSON(sent)).toImage(), painted)).toBe(true);
	}
}

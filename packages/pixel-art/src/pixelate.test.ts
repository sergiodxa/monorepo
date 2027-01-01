/**
 * Checks the size, the colors and the pattern an image comes out with, and that the photo of a phone
 * held sideways comes out upright.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Image } from "@sdxc/image";

import { decoded } from "@sdxc/image";
import { isFailure, unwrap } from "@sdxc/result";
import { expect, expectTypeOf, test } from "vitest";

import type { Bitmap } from "./bitmap.js";

import { pixelate } from "./pixelate.js";

/** An image that goes from black on the left to white on the right. */
function gradient(width: number, height: number): Image {
	let data = new Uint8ClampedArray(width * height * 4).fill(255);
	for (let index = 0; index < width * height; index++)
		data.fill(Math.round(((index % width) / (width - 1)) * 255), index * 4, index * 4 + 3);
	return { width, height, data };
}

/** The color names a bitmap shows. */
function shown(bitmap: Bitmap): Set<string | null> {
	let names = new Set<string | null>();
	bitmap.clone().paint((_x, _y, color) => void names.add(color));
	return names;
}

test("makes an image small, in proportion, with at most the colors asked for", async () => {
	let art = unwrap(await pixelate(decoded(gradient(256, 128)), { width: 32, colors: 4 }));
	expect([art.width, art.height]).toEqual([32, 16]);
	expect(shown(art).size).toBe(4);
	for (let name of Object.keys(art.colors)) expect(name).toMatch(/^#[0-9a-f]{6}$/);
});

test("chooses up to 16 colors and keeps the size by default", async () => {
	let art = unwrap(await pixelate(gradient(64, 8), { anchor: { x: 32, y: 8 } }));
	expect([art.width, art.height]).toEqual([64, 8]);
	expect(shown(art).size).toBe(16);
	expect(art.anchor).toEqual({ x: 32, y: 8 });
});

test("dither mixes the same colors in a pattern", async () => {
	let flat = unwrap(await pixelate(gradient(64, 8), { colors: 3 }));
	let mixed = unwrap(await pixelate(gradient(64, 8), { colors: 3, dither: true }));
	expect(mixed.colors).toEqual(flat.colors);
	let changes = (bitmap: Bitmap) =>
		Array.from({ length: 63 }, (_, x) => bitmap.get(x, 0) !== bitmap.get(x + 1, 0)).filter(Boolean)
			.length;
	expect(changes(flat)).toBe(2);
	expect(changes(mixed)).toBeGreaterThan(2);
});

test("uses the palettes it is given", async () => {
	let palettes = { default: { ink: "#000", paper: "#fff" }, sepia: { paper: "#e8d8b0" } };
	let art = unwrap(await pixelate(gradient(64, 8), { width: 16, palettes }));
	expectTypeOf(art.get(0, 0)).toEqualTypeOf<"ink" | "paper" | null>();
	expect([art.get(0, 0), art.get(15, 0)]).toEqual(["ink", "paper"]);
	expect(art.recolor("sepia").colors.paper).toBe("#e8d8b0");
});

test("turns an image by its orientation", async () => {
	let art = unwrap(await pixelate({ ...gradient(64, 8), orientation: 6 } as Image));
	expect([art.width, art.height]).toEqual([8, 64]);
});

test("fails for a size out of range", async () => {
	expect(isFailure(await pixelate(gradient(8, 8), { width: 0 }))).toBe(true);
});

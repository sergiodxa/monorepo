/**
 * Checks the way between rows of keys and bitmaps: nothing is lost in either direction, and a palette may have keys
 * a color name cannot be, and more of them than fit in a byte.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { expect, test } from "vitest";

import { bitmapOf, colorsOf, rowsOf } from "./bitmap";
import { bitmapPaths } from "./paths";

test("rows go to a bitmap and back", () => {
	let keys = { a: "edge", b: "shine" } as const;
	let palettes = { default: { edge: "#102030", shine: "#ff800080" } };
	let bitmap = Bitmap.parse(["ab.", "..a"], { palettes, keys });
	expect(rowsOf(bitmap, keys)).toEqual(["ab.", "..a"]);
	expect(colorsOf(bitmap, keys)).toEqual({ a: "#102030", b: "#ff800080" });
});

test("a palette may name its colors with digits and have hundreds of them", () => {
	let keys = Array.from({ length: 400 }, (_, index) => String.fromCharCode(0x4e00 + index));
	let palette = { 0: "#010203", ...Object.fromEntries(keys.map((key) => [key, "#0a0b0c"])) };
	let bitmap = bitmapOf({ grid: [`0.${keys[399]}`], palette });
	expect([...bitmap.toImage().data]).toEqual([1, 2, 3, 255, 0, 0, 0, 0, 10, 11, 12, 255]);
});

test("each color of a bitmap has a path with a rectangle for each of its runs", () => {
	let grid = ["aab.", ".bba"];
	let bitmap = Bitmap.parse(grid, { palettes: { default: { a: "#000", b: "#fff" } } });
	expect([...bitmapPaths(bitmap)]).toEqual([
		["a", "M0 0h2v1h-2zM3 1h1v1h-1z"],
		["b", "M2 0h1v1h-1zM1 1h2v1h-2z"],
	]);
});

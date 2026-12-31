/**
 * Checks that every place of a map gets the tile its neighbors ask for, from tiles drawn one by one
 * and from tiles cut out of a single patch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Autotile } from "./autotile.js";
import { Bitmap } from "./bitmap.js";
import { Sheet } from "./sheet.js";

const PALETTES = { default: { w: "#3c68b4", s: "#e0c080", c: "#ffffff" } };

/** A lake of six by six pixels, tiles of two: a shore around it and water inside. */
const LAKE = Bitmap.parse(["ssssss", "swwwws", "swwwws", "swwwws", "swwwws", "ssssss"], {
	palettes: PALETTES,
});

/** Where the shore turns inward. */
const INNER = Bitmap.parse(["cc", "cc"], { palettes: PALETTES });

/** Whether a place of a map has water. */
function waterIn(map: ReadonlyArray<string>): Autotile.Joins {
	return (column, row) => map[row]?.[column] === "~";
}

/** The rows of a bitmap by the names of its colors. */
function rowsOf(bitmap: Bitmap<string, any>): string[] {
	return Array.from({ length: bitmap.height }, (_, y) =>
		Array.from({ length: bitmap.width }, (__, x) => bitmap.get(x, y) ?? ".").join(""),
	);
}

test("there are sixteen shapes by their sides and forty-seven with corners", () => {
	expect(Autotile.shapes()).toHaveLength(16);
	expect(Autotile.shapes({ corners: true })).toHaveLength(47);
	expect(new Set(Autotile.shapes({ corners: true }).map(({ id }) => id)).size).toBe(47);
});

test("a corner only counts between two sides that join", () => {
	let map = ["~~~", ".~.", "..."];
	let options = { corners: true };
	expect(Autotile.shapeAt(1, 1, waterIn(map), options)).toMatchObject({
		top: true,
		topLeft: false,
		topRight: false,
		left: false,
	});
	let whole = waterIn(["~~", "~~"]);
	expect(Autotile.shapeAt(0, 0, whole, options)).toMatchObject({
		right: true,
		bottomRight: true,
		bottom: true,
		top: false,
	});
	expect(Autotile.shapeAt(0, 0, whole).bottomRight).toBe(false);
	expect(Autotile.shapeAt(0, 0, whole)).toBe(Autotile.shapeAt(0, 0, whole));
});

test("a patch laid as three by three gives the drawing it was cut from", () => {
	let water = Autotile.from(LAKE);
	let joins = waterIn(["~~~", "~~~", "~~~"]);
	let pieces = [0, 1, 2].flatMap((row) =>
		[0, 1, 2].map((column) => ({
			bitmap: water.tileAt(column, row, joins),
			x: column * water.width,
			y: row * water.height,
		})),
	);
	expect(Bitmap.compose({ width: 6, height: 6 }, pieces).data).toEqual(LAKE.toImage().data);
});

test("a place on its own takes the four corners, and a line its two sides", () => {
	let water = Autotile.from(LAKE);
	expect(rowsOf(water.tileAt(0, 0, () => false))).toEqual(["ss", "ss"]);
	let middle = water.tileAt(1, 0, (_, row) => row === 0);
	expect(rowsOf(middle)).toEqual(["ss", "ss"]);
	expect(rowsOf(water.tileAt(0, 0, () => true))).toEqual(["ww", "ww"]);
});

test("the inner tile shows only in the corners that are missing", () => {
	let water = Autotile.from(LAKE, { inner: INNER });
	let joins = waterIn(["~~.", "~~~", "~~~"]);
	expect(rowsOf(water.tileAt(1, 1, joins))).toEqual(["wc", "ww"]);
	expect(rowsOf(Autotile.from(LAKE).tileAt(1, 1, joins))).toEqual(["ww", "ww"]);
});

test("tiles of an odd size are cut whole", () => {
	let patch = new Bitmap({ width: 9, height: 9, palettes: PALETTES }).paint((x, y) =>
		(x * 3 + y) % 2 === 0 ? "w" : "s",
	);
	let inner = new Bitmap({ width: 3, height: 3, palettes: PALETTES }).rect(0, 0, 3, 3, "c");
	let tiles = Autotile.from(patch, { inner });
	expect(
		[...tiles].every(([, tile]) => tile.width === 3 && !rowsOf(tile).join("").includes(".")),
	).toBe(true);
});

test("an anchor in the patch moves none of its pixels", () => {
	let moved = Bitmap.parse(rowsOf(LAKE), { palettes: PALETTES, anchor: { x: 3, y: 5 } });
	let one = Autotile.from(moved).tileAt(0, 0, (x) => x === 1);
	expect(rowsOf(one)).toEqual(rowsOf(Autotile.from(LAKE).tileAt(0, 0, (x) => x === 1)));
	expect(one.anchor).toEqual({ x: 0, y: 0 });
});

test("it asks for each tile once, keeps them read-only and changes them together", () => {
	let asked: number[] = [];
	let water = new Autotile((shape) => {
		asked.push(shape.id);
		return new Bitmap({ width: 2, height: 2, palettes: PALETTES }).set(0, 0, "w");
	});
	expect(asked).toHaveLength(16);
	expect(() => water.tileAt(0, 0, () => true).set(0, 0, "s")).toThrow(TypeError);
	let dark = water.map((tile) => tile.recolor({ w: "#000000" }));
	expect(dark.tileAt(0, 0, () => true).colors.w).toBe("#000000");
	expect(dark.corners).toBe(false);
});

test("a sheet takes all of its tiles", () => {
	let water = Autotile.from(LAKE, { inner: INNER });
	let sheet = new Sheet({ water });
	let tile = water.tileAt(0, 0, () => true);
	expect(sheet.region(tile)).toMatchObject({ width: 2, height: 2 });
});

test("it refuses drawings that do not match", () => {
	let small = new Bitmap({ width: 4, height: 6, palettes: PALETTES });
	expect(() => Autotile.from(small)).toThrow("three tiles wide");
	expect(() => Autotile.from(LAKE, { inner: small })).toThrow("inner must be a tile of 2×2");
	expect(
		() =>
			new Autotile(({ id }) => new Bitmap({ width: 1 + (id % 2), height: 1, palettes: PALETTES })),
	).toThrow("the first is 1×1");
});

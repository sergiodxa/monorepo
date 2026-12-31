/**
 * What a game can count on from a sheet: every drawing whole in its region, none over another, and
 * equal ones stored once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, expectTypeOf, test } from "vitest";

import { Bitmap } from "./bitmap.js";
import { Sheet } from "./sheet.js";
import { Sprite } from "./sprite.js";

const PALETTES = { default: { a: "#102030", b: "#ff800080" }, red: { b: "#ff0000" } };

/** A bitmap of a size with a rectangle that leaves its first pixel empty. */
function block(width: number, height: number, anchor = { x: 0, y: 0 }) {
	let bitmap = new Bitmap({ width, height, anchor, palettes: PALETTES });
	return bitmap.rect(0, 0, width, height, "a").rect(1, 1, 2, 2, "b").set(0, 0, null);
}

/** The bytes a region covers in the image. */
function cut({ data, width }: Bitmap.Pixels, region: Sheet.Region): number[] {
	return Array.from({ length: region.height }, (_, row) => {
		let from = ((region.y + row) * width + region.x) * 4;
		return Array.from(data.subarray(from, from + region.width * 4));
	}).flat();
}

const STAND = block(6, 6, { x: 3, y: 5 });
const SLIME = new Sprite({
	frames: { stand: STAND, low: STAND.clone().rect(0, 0, 6, 2, null) },
	animations: { idle: { frames: ["stand", "low"], duration: 100 } },
});

test.each([0, 1, 3])("keeps every drawing whole and apart with a gap of %d", (gap) => {
	let sizes = Array.from({ length: 40 }, (_, index) => [3 + (index % 7), 3 + (index % 5)] as const);
	let blocks = sizes.map(([width, height]) => block(width, height, { x: width / 2, y: -0.3 }));
	let sheet = new Sheet({ ...Object.fromEntries(blocks.entries()), slime: SLIME }, { gap });
	let image = sheet.toImage();
	expect([image.width, image.height]).toEqual([sheet.width, sheet.height]);
	let bitmaps = [...blocks, ...[...SLIME].map(([, frame]) => frame)];
	let regions = new Map<string, Sheet.Region>();
	for (let bitmap of bitmaps) {
		let region = sheet.region(bitmap);
		expect(cut(image, region)).toEqual([...bitmap.toImage().data]);
		regions.set(`${region.x},${region.y}`, region);
	}
	let all = [...regions.values()];
	for (let one of all) {
		expect(one.x + one.width).toBeLessThanOrEqual(sheet.width);
		expect(one.y + one.height).toBeLessThanOrEqual(sheet.height);
		let near = all.filter(
			(other) =>
				one.x < other.x + other.width + gap &&
				other.x < one.x + one.width + gap &&
				one.y < other.y + other.height + gap &&
				other.y < one.y + one.height + gap,
		);
		expect(near).toEqual([one]);
	}
});

test("finds a bitmap by its name or itself, and a frame by its bitmap", () => {
	let wall = block(8, 4, { x: 4, y: 3 });
	let sheet = new Sheet({ wall, slime: SLIME });
	expect(sheet.region("wall")).toBe(sheet.region(wall));
	expect(sheet.region("wall")).toMatchObject({ width: 8, height: 4, anchor: { x: 4, y: 3 } });
	expect(sheet.region(SLIME.frameAt("idle", 150))).toBe(sheet.region(SLIME.frame("low")));
	expectTypeOf<Parameters<(typeof sheet)["region"]>[0]>().toEqualTypeOf<
		"wall" | Bitmap<any, any>
	>();
});

test("refuses what it does not have", () => {
	let sheet = new Sheet({ wall: block(4, 4), slime: SLIME });
	// @ts-expect-error -- there is no such drawing
	expect(() => sheet.region("door")).toThrow("There is no drawing named door");
	// @ts-expect-error -- a sprite has many regions
	expect(() => sheet.region("slime")).toThrow("slime is several drawings");
	expect(() => sheet.region(block(4, 4))).toThrow("does not have that bitmap");
	expect(() => new Sheet({})).toThrow("needs a drawing");
	for (let gap of [-1, 0.5, Number.NaN])
		expect(() => new Sheet({ wall: STAND }, { gap })).toThrow(RangeError);
});

test("stores what looks the same once, each with its own anchor", () => {
	let one = block(5, 5);
	let sheet = new Sheet({ one, same: block(5, 5, { x: 2, y: 4 }), red: one.recolor("red") });
	let [first, same, red] = [sheet.region("one"), sheet.region("same"), sheet.region("red")];
	expect([same.x, same.y]).toEqual([first.x, first.y]);
	expect(same.anchor).toEqual({ x: 2, y: 4 });
	expect([red.x, red.y]).not.toEqual([first.x, first.y]);
	expect(sheet.width * sheet.height).toBe(50);
});

test("keeps the drawings as they were, whoever writes on them or on the image", () => {
	let wall = block(4, 4);
	let sheet = new Sheet({ wall });
	let before = [...sheet.toImage().data];
	wall.rect(0, 0, 4, 4, "b");
	sheet.toImage().data.fill(0);
	expect([...sheet.toImage().data]).toEqual(before);
});

test("puts tiles of one size in a square", () => {
	let tiles = Array.from({ length: 16 }, (_, index) =>
		block(8, 8).set(7 - (index % 4), 7 - (index >> 2), "b"),
	);
	let { height, width } = new Sheet(Object.fromEntries(tiles.entries()));
	expect([width, height]).toEqual([32, 32]);
});

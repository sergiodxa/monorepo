/**
 * What a drawing can count on: hard edges that stay inside the bitmap, transformations that leave
 * the original alone and keep its anchor over the same place, and files read back as they looked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { quantize } from "@sdxc/image/transform";
import { decode } from "@sdxc/png/decode";
import { encode } from "@sdxc/png/encode";
import { Canvas, color } from "@sdxc/raster";
import { isFailure, unwrap } from "@sdxc/result";
import { decode as decodeWebP } from "@sdxc/webp/decode";
import { encode as encodeWebP } from "@sdxc/webp/encode";
import { describe, expect, expectTypeOf, test } from "vitest";

import type { PaletteOf } from "./bitmap.js";

import { Bitmap } from "./bitmap.js";

const NORMAL = { a: "#102030", b: "#ff8000", c: "#ffffff80" };
const PALETTES = { default: NORMAL, red: { b: "#ff0000" } };

/** The bitmap as rows of its one-letter colors. */
function rows(bitmap: Bitmap<any, any>): string[] {
	return Array.from({ length: bitmap.height }, (_, y) =>
		Array.from({ length: bitmap.width }, (__, x) => bitmap.get(x, y) ?? ".").join(""),
	);
}

/** An empty bitmap of a size. */
function blank(width: number, height: number) {
	return new Bitmap({ width, height, palettes: PALETTES });
}

/** Goes through text, as a file does. */
function stored(value: unknown): Record<string, unknown> {
	return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

describe("drawing", () => {
	test("sets, reads and clears pixels, and ignores what is outside", () => {
		let bitmap = blank(2, 2).set(0, 0, "a").set(1, 1, "b").set(5, 0, "a").set(-1, 0, "a");
		expect(rows(bitmap)).toEqual(["a.", ".b"]);
		expect(bitmap.set(0, 0, null).get(0, 0)).toBeNull();
		expect(bitmap.get(9, 9)).toBeNull();
	});

	test("cuts a rectangle at the sides", () => {
		expect(rows(blank(4, 3).rect(-1, 1, 3, 9, "a"))).toEqual(["....", "aa..", "aa.."]);
		expect(rows(blank(2, 1).rect(0, 0, Infinity, Infinity, "a"))).toEqual(["aa"]);
	});

	test("draws round and symmetric ellipses", () => {
		expect(rows(blank(6, 6).ellipse(0, 0, 6, 6, "a"))).toEqual([
			".aaaa.",
			"aaaaaa",
			"aaaaaa",
			"aaaaaa",
			"aaaaaa",
			".aaaa.",
		]);
		let wide = blank(15, 8).ellipse(0, 0, 15, 8, "a");
		expect(rows(wide)).toEqual(rows(wide.flipX()));
		expect(rows(wide)).toEqual(rows(wide.flipY()));
	});

	test("draws a line with both ends", () => {
		expect(rows(blank(4, 3).line(0, 0, 3, 2, "a"))).toEqual(["a...", ".aa.", "...a"]);
		expect(rows(blank(3, 1).line(2, 0, 0, 0, "a"))).toEqual(["aaa"]);
	});

	test("fills a polygon, corners included", () => {
		let corners = [
			[0, 0],
			[4, 0],
			[0, 4],
		] as const;
		expect(rows(blank(5, 5).polygon(corners, "a"))).toEqual([
			"aaaaa",
			"aaaa.",
			"aaa..",
			"aa...",
			"a....",
		]);
	});

	test("fills an area up to its edge", () => {
		let bitmap = Bitmap.parse(["a.a.", "aaa.", "..a."], { palettes: PALETTES });
		expect(rows(bitmap.fill(3, 0, "b"))).toEqual(["a.ab", "aaab", "..ab"]);
		expect(rows(bitmap.fill(3, 0, "b"))).toEqual(["a.ab", "aaab", "..ab"]);
	});

	test("asks a rule for each pixel", () => {
		let bitmap = blank(3, 1).rect(0, 0, 3, 1, "a");
		bitmap.paint((x) => (["b", null, undefined] as const)[x]);
		expect(rows(bitmap)).toEqual(["b.a"]);
	});

	test("stamps by the anchor and by color name", () => {
		let hat = Bitmap.parse(["b", "b"], {
			palettes: { default: { b: "#000", a: "#111" } },
			anchor: { x: 0, y: 2 },
		});
		expect(rows(blank(3, 3).rect(0, 2, 3, 1, "a").stamp(hat, 1, 2))).toEqual([".b.", ".b.", "aaa"]);
		let other = Bitmap.parse(["z"], { palettes: { default: { z: "#000" } } });
		expect(() => blank(1, 1).stamp(other as unknown as Bitmap<"a">, 0, 0)).toThrow("named z");
	});

	test("draws a line around what is drawn", () => {
		let shape = () => Bitmap.parse(["ab.", "a.."], { palettes: PALETTES });
		let bitmap = shape();
		expect(bitmap.outline("c")).toBe(bitmap);
		expect(rows(bitmap)).toEqual(["abc", "ac."]);
		expect(rows(shape().outline("c", { corners: true }))).toEqual(["abc", "acc"]);
	});

	test.each([1.5, Number.NaN, Infinity])("refuses the pixel at %d", (x) => {
		for (let draw of [
			() => blank(3, 3).set(x, 1, "a"),
			() => blank(3, 3).get(1, x),
			() => blank(3, 3).fill(x, 1, "a"),
		])
			expect(draw).toThrow(`A pixel is at a whole x and y`);
	});

	test("moves shapes to whole pixels and refuses what is no number", () => {
		expect(rows(blank(4, 1).rect(1.5, 0, 1.2, 1, "a"))).toEqual(["..a."]);
		for (let draw of [
			() => blank(3, 3).rect(Number.NaN, 0, 1, 1, "a"),
			() => blank(3, 3).rect(0, 0, 1, Number.NaN, "a"),
			() => blank(3, 3).ellipse(0, 0, Number.NaN, 2, "a"),
			() => blank(3, 3).line(0, 0, Infinity, 2, "a"),
			() => blank(3, 3).polygon([[Number.NaN, 0]], "a"),
			() => blank(3, 3).stamp(blank(1, 1), Number.NaN, 0),
			() => blank(3, 3).tint("#fff", Number.NaN),
			() => new Bitmap({ width: 1, height: 1, palettes: PALETTES, anchor: { x: NaN, y: 0 } }),
		])
			expect(draw).toThrow(RangeError);
	});

	test("refuses to draw on a frozen bitmap, and copies it to one that draws", () => {
		let frozen = blank(2, 1).set(0, 0, "a");
		Object.freeze(frozen);
		for (let draw of [
			() => frozen.set(1, 0, "a"),
			() => frozen.rect(0, 0, 2, 1, "b"),
			() => frozen.ellipse(0, 0, 2, 1, "b"),
			() => frozen.line(0, 0, 1, 0, "b"),
			() => frozen.polygon([[0, 0]], "b"),
			() => frozen.fill(0, 0, "b"),
			() => frozen.paint(() => "b"),
			() => frozen.stamp(blank(1, 1), 0, 0),
			() => frozen.outline("b"),
		])
			expect(draw).toThrow(TypeError);
		expect(rows(frozen)).toEqual(["a."]);
		expect(rows(frozen.clone().set(1, 0, "b"))).toEqual(["ab"]);
		expect(rows(frozen.flipX().set(0, 0, "b"))).toEqual(["ba"]);
	});

	test("rejects a color the palette lacks", () => {
		// @ts-expect-error -- the names come from the palette
		expect(() => blank(1, 1).set(0, 0, "z")).toThrow(RangeError);
	});
});

describe("palettes", () => {
	test("complete what a variant leaves out from default", () => {
		let bitmap = Bitmap.parse(["ab"], { palettes: PALETTES });
		expect(bitmap.recolor("red").colors).toEqual({ ...NORMAL, b: "#ff0000" });
		expect(bitmap.recolor("red").recolor({ a: "#000" }).colors).toEqual({ ...NORMAL, a: "#000" });
		expect([...bitmap.recolor("red").toImage().data]).toEqual([16, 32, 48, 255, 255, 0, 0, 255]);
		expect([...bitmap.toImage().data]).toEqual([16, 32, 48, 255, 255, 128, 0, 255]);
	});

	test("are frozen once they are read, so a later change throws", () => {
		let palettes = { default: { a: "#102030" }, red: { a: "#ff0000" } };
		let changes = { a: "#000000" };
		let keys: Record<string, "a"> = { x: "a" };
		Bitmap.parse(["x"], { palettes, keys }).recolor(changes);
		for (let change of [
			() => (palettes.default.a = "#ffffff"),
			() => (palettes.red.a = "#ffffff"),
			() => (palettes.red = { a: "#ffffff" }),
			() => (changes.a = "#ffffff"),
			() => (keys["y"] = "a"),
		])
			expect(change).toThrow(TypeError);
	});

	test("leave a file that was read open to changes", () => {
		let file = stored(blank(1, 1));
		unwrap(Bitmap.fromJSON(file));
		expect(Object.isFrozen(file["palettes"])).toBe(false);
	});

	test("are checked by their types", () => {
		let bitmap = blank(1, 1);
		expectTypeOf(bitmap).toEqualTypeOf<Bitmap<"a" | "b" | "c", "default" | "red">>();
		expectTypeOf(bitmap.get(0, 0)).toEqualTypeOf<"a" | "b" | "c" | null>();
		// @ts-expect-error -- there is no such palette
		expect(() => bitmap.recolor("blue")).toThrow("There is no palette named blue");
		// @ts-expect-error -- there is no such color
		expect(() => bitmap.recolor({ z: "#000" })).toThrow("There is no color named z");
		// @ts-expect-error -- a variant has only the names of the original
		let wrong: PaletteOf<typeof NORMAL> = { z: "#000" };
		let right: PaletteOf<typeof NORMAL> = { b: "#000" };
		expect(right).not.toEqual(wrong);
		let size = { width: 1, height: 1 };
		let original = { a: "#000" };
		// @ts-expect-error -- a variant has only the names of default
		let make = () => new Bitmap({ ...size, palettes: { default: original, red: { z: "#000" } } });
		expect(make).toThrow("There is no color named z");
	});

	test("take any CSS color and refuse the rest", () => {
		let palettes = { default: { short: "#f80", name: "red", call: "rgb(0 0 255 / 50%)" } };
		let bitmap = new Bitmap({ width: 3, height: 1, palettes });
		bitmap.set(0, 0, "short").set(1, 0, "name").set(2, 0, "call");
		expect([...bitmap.toImage().data]).toEqual([255, 136, 0, 255, 255, 0, 0, 255, 0, 0, 255, 128]);
		let make = (colors: Record<string, string>) =>
			new Bitmap({ width: 1, height: 1, palettes: { default: colors } });
		expect(() => make({ a: "nope" })).toThrow("Not a CSS color: nope");
		let many = Array.from({ length: 65_536 }, (_, index) => [`c${index}`, "#000"]);
		expect(() => make(Object.fromEntries(many))).toThrow("up to 65535");
	});

	test("go past 255 with every method", () => {
		let hex = (index: number) => `#${(index + 1).toString(16).padStart(6, "0")}`;
		let colors = Array.from({ length: 300 }, (_, index) => [`c${index}`, hex(index)]);
		let palettes = { default: Object.fromEntries(colors) as Record<string, string> };
		let bitmap = new Bitmap({ width: 300, height: 2, palettes });
		bitmap.paint((x, y) => (y === 0 ? `c${x}` : null));
		let row = (from: Bitmap<string, any>, y = 0) =>
			Array.from({ length: from.width }, (_, x) => from.get(x, y));
		let names = colors.map(([name]) => name);
		expect(row(bitmap)).toEqual(names);
		expect(row(bitmap.flipX())).toEqual([...names].reverse());
		expect(row(bitmap.flipY(), 1)).toEqual(names);
		expect(bitmap.rotate(90).get(1, 299)).toBe("c299");
		expect(bitmap.scale(2).get(599, 1)).toBe("c299");
		expect(bitmap.crop({ x: 298, y: 0, width: 2, height: 1 }).get(1, 0)).toBe("c299");
		expect(row(bitmap.clone().stamp(bitmap, 0, 1), 1)).toEqual(names);
		expect(Array.from(bitmap.toImage().data.slice(299 * 4, 300 * 4))).toEqual([0, 1, 44, 255]);
		expect(Bitmap.compose(bitmap, [{ bitmap, x: 0, y: 0 }])).toEqual(bitmap.toImage());
		let back = unwrap(Bitmap.fromJSON(JSON.parse(JSON.stringify(bitmap))));
		expect(back.toImage()).toEqual(bitmap.toImage());
		let last = Bitmap.parse(["z"], { palettes, keys: { z: "c299" } });
		expect(last.toJSON().pixels).toBe("LAE=");
	});

	test("tint and flatten every color, keeping what lets through", () => {
		let bitmap = Bitmap.parse(["ac"], { palettes: PALETTES });
		expect(bitmap.tint("#ffffff", 0).colors).toEqual(NORMAL);
		expect(bitmap.tint("#000000", 1).colors).toMatchObject({ a: "#000000", c: "#00000080" });
		expect(bitmap.silhouette("#fff").colors).toEqual({ a: "#ffffff", b: "#ffffff", c: "#ffffff" });
	});
});

describe("transformations", () => {
	let shape = Bitmap.parse(["ab.", "a.."], { palettes: PALETTES, anchor: { x: 1, y: 2 } });

	test.each([
		["flipX", shape.flipX(), [".ba", "..a"], { x: 2, y: 2 }],
		["flipY", shape.flipY(), ["a..", "ab."], { x: 1, y: 0 }],
		["rotate 90", shape.rotate(90), ["aa", ".b", ".."], { x: 0, y: 1 }],
		["rotate 180", shape.rotate(180), ["..a", ".ba"], { x: 2, y: 0 }],
		["rotate 270", shape.rotate(270), ["..", "b.", "aa"], { x: 2, y: 2 }],
		["scale", shape.scale(2), ["aabb..", "aabb..", "aa....", "aa...."], { x: 2, y: 4 }],
		["trim", shape.trim(), ["ab", "a."], { x: 1, y: 2 }],
		["pad", shape.pad(1), [".....", ".ab..", ".a...", "....."], { x: 2, y: 3 }],
		["crop", shape.crop({ x: 1, y: -1, width: 3, height: 2 }), ["...", "b.."], { x: 0, y: 3 }],
	])("%s answers a new bitmap with its anchor in place", (_, made, expected, anchor) => {
		expect(rows(made)).toEqual(expected);
		expect(made.anchor).toEqual(anchor);
		expect(rows(shape)).toEqual(["ab.", "a.."]);
	});

	test("four quarter turns come back to the start", () => {
		let turned = shape.rotate(90).rotate(90).rotate(90).rotate(90);
		expect(turned.toJSON()).toEqual(shape.toJSON());
		expect(shape.rotate(270).toJSON()).toEqual(shape.rotate(180).rotate(90).toJSON());
	});

	test("an empty bitmap trims to one empty pixel", () => {
		expect(rows(blank(5, 5).trim())).toEqual(["."]);
	});

	test("refuses parts of a pixel", () => {
		expect(() => shape.scale(1.5)).toThrow(RangeError);
		expect(() => shape.pad(0.5)).toThrow(RangeError);
		expect(() => shape.pad(-2)).toThrow(RangeError);
	});

	test("drawing on a copy leaves the original", () => {
		shape.clone().set(2, 1, "b");
		shape.recolor("red").set(2, 1, "b");
		expect(shape.get(2, 1)).toBeNull();
	});
});

describe("compose", () => {
	test("puts each bitmap in its own colors by its anchor, cut at the sides", () => {
		let one = Bitmap.parse(["aa"], { palettes: { default: { a: "#010101" } } });
		let two = Bitmap.parse([".a", "aa"], {
			palettes: { default: { a: "#02020280" } },
			anchor: { x: 1, y: 1 },
		});
		let { data, height, width } = Bitmap.compose({ width: 3, height: 1 }, [
			{ bitmap: one, x: 0, y: 0 },
			{ bitmap: two, x: 2, y: 1 },
			{ bitmap: one, x: 2, y: 5 },
		]);
		expect([width, height]).toEqual([3, 1]);
		expect([...data]).toEqual([1, 1, 1, 255, 1, 1, 1, 255, 2, 2, 2, 128]);
	});
});

describe("images", () => {
	test("take the nearest color, with hard edges", () => {
		let data = Uint8ClampedArray.from([20, 30, 40, 255, 250, 120, 9, 200, 255, 128, 0, 90]);
		let bitmap = unwrap(Bitmap.from({ width: 3, height: 1, data }, { palettes: PALETTES }));
		expect(rows(bitmap)).toEqual(["ab."]);
	});

	test("read pixels that start anywhere in memory", () => {
		let buffer = new Uint8ClampedArray(9);
		buffer.set([255, 128, 0, 255], 1);
		let image = { width: 1, height: 1, data: buffer.subarray(1, 5) };
		expect(rows(unwrap(Bitmap.from(image, { palettes: PALETTES })))).toEqual(["b"]);
	});

	test.each([
		[2, 2, 4, "An image of 2×2 has 16 bytes, got 4"],
		[1, 1, 8, "An image of 1×1 has 4 bytes, got 8"],
		[0, 0, 0, "over 0, got 0×0"],
		[Number.NaN, 1, 4, "over 0, got NaN×1"],
	])("fail when %d×%d comes with %d bytes", (width, height, bytes, message) => {
		let image = { width, height, data: new Uint8ClampedArray(bytes) };
		let result = Bitmap.from(image, { palettes: PALETTES });
		expect(isFailure(result) && result.error.message).toContain(message);
	});

	test("go through PNG, lossless WebP and a canvas and come back the same", async () => {
		let opaque = { default: { a: "#102030", b: "#ff8000" } };
		let bitmap = new Bitmap({ width: 24, height: 24, palettes: opaque })
			.ellipse(2, 4, 20, 18, "b")
			.outline("a");
		let image = bitmap.toImage();
		let png = unwrap(await encode(image).bytes());
		expect(unwrap(await decode(png).image()).data).toEqual(image.data);
		let webp = unwrap(await encodeWebP(image, { lossless: true }).bytes());
		let decoded = unwrap(await decodeWebP(webp).image());
		let back = unwrap(Bitmap.from(decoded, { palettes: opaque }));
		expect(back.toJSON()).toEqual(bitmap.toJSON());
		let canvas = new Canvas(2, 1);
		canvas.fillRect(0, 0, 1, 1, color("#ff8000"));
		let rendered = unwrap(await canvas.render());
		expect(rows(unwrap(Bitmap.from(rendered, { palettes: opaque })))).toEqual(["b."]);
	});
});

describe("images without palettes", () => {
	test("keep every color with its opacity, and come back the same", () => {
		let data = Uint8ClampedArray.from([1, 2, 3, 255, 9, 9, 9, 0, 255, 0, 0, 64, 1, 2, 3, 255]);
		let bitmap = unwrap(Bitmap.from({ width: 4, height: 1, data }));
		expect(bitmap.colors).toEqual({ "#010203": "#010203", "#ff000040": "#ff000040" });
		expect([bitmap.get(1, 0), bitmap.get(3, 0)]).toEqual([null, "#010203"]);
		data.fill(0, 4, 8);
		expect(bitmap.toImage().data).toEqual(data);
		expectTypeOf(bitmap.get(0, 0)).toEqualTypeOf<string | null>();
	});

	test("give a photo its own colors once it has few", async () => {
		let photo = new Uint8ClampedArray(64 * 64 * 4).map((_, at) =>
			at % 4 === 3 ? 255 : ((at >> 2) * (at % 4 === 0 ? 3 : 7)) & 255,
		);
		let few = unwrap(
			await quantize({ width: 64, height: 64, data: photo }, { colors: 16 }).image(),
		);
		let bitmap = unwrap(Bitmap.from(few));
		expect(Object.keys(bitmap.colors).length).toBeLessThanOrEqual(16);
		expect(bitmap.toImage().data).toEqual(few.data);
	});

	test("read one with nothing drawn, and refuse too many colors", () => {
		let clear = unwrap(Bitmap.from({ width: 2, height: 1, data: new Uint8ClampedArray(8) }));
		expect([clear.isEmpty, clear.colors]).toEqual([true, {}]);
		let words = Uint32Array.from({ length: 65_536 }, (_, index) => index + 0xff000000);
		let data = new Uint8ClampedArray(words.buffer);
		let result = Bitmap.from({ width: 256, height: 256, data });
		expect(isFailure(result) && result.error.message).toContain("over 65535 colors");
	});
});

describe("dithering", () => {
	let palettes = { default: { ink: "#000000", paper: "#ffffff" } };

	/** An image of one gray. */
	function gray(tone: number) {
		let data = new Uint8ClampedArray(16 * 16 * 4).map((_, at) => (at % 4 === 3 ? 255 : tone));
		return { width: 16, height: 16, data };
	}

	test("mixes as much of each color as the image needs", () => {
		for (let tone of [64, 128, 191]) {
			let bitmap = unwrap(Bitmap.from(gray(tone), { palettes, dither: true }));
			let light = 0;
			bitmap.paint((_, __, color) => void (light += color === "paper" ? 1 : 0));
			expect(light / 256).toBeCloseTo(tone / 255, 1);
		}
	});

	test("leaves a color of the palette flat, and all of them without it", () => {
		for (let [image, options] of [
			[gray(255), { palettes, dither: true }],
			[gray(140), { palettes }],
		] as const) {
			let bitmap = unwrap(Bitmap.from(image, options));
			expect(bitmap.paint((_, __, color) => (color === "paper" ? null : color)).isEmpty).toBe(true);
		}
	});
});

describe("tiles", () => {
	test("cut a drawing by rows and columns, filling what is past its sides", () => {
		let bitmap = Bitmap.parse(["aab", "aab", "ccc"], {
			palettes: PALETTES,
			anchor: { x: 1, y: 2 },
		});
		let tiles = bitmap.tiles({ width: 2, height: 2 });
		expect(tiles.map((row) => row.map(rows))).toEqual([
			[
				["aa", "aa"],
				["b.", "b."],
			],
			[
				["cc", ".."],
				["c.", ".."],
			],
		]);
		expect(tiles[1]?.[1]?.anchor).toEqual({ x: 0, y: 0 });
	});

	test("skip the margin and the gaps of a sheet", () => {
		let sheet = Bitmap.parse([".....", ".a.b.", ".....", ".c.a.", "....."], {
			palettes: PALETTES,
		});
		let tiles = sheet.tiles({ width: 1, height: 1, gap: 1, margin: 1 });
		expect(tiles.map((row) => row.flatMap(rows))).toEqual([
			["a", "b"],
			["c", "a"],
		]);
	});

	test("refuse sizes and gaps that are not whole", () => {
		expect(() => blank(4, 4).tiles({ width: 0, height: 2 })).toThrow("over 0");
		expect(() => blank(4, 4).tiles({ width: 2, height: 2, gap: 0.5 })).toThrow("gap");
		expect(() => blank(4, 4).tiles({ width: 2, height: 2, margin: -1 })).toThrow("margin");
	});
});

describe("stretch", () => {
	let frame = Bitmap.parse(["abca", "b..b", "abca"], { palettes: PALETTES });

	test("keeps the corners, and repeats the sides and the middle", () => {
		expect(rows(frame.stretch({ width: 7, height: 5, edges: 1 }))).toEqual([
			"abcbcba",
			"b.....b",
			"b.....b",
			"b.....b",
			"abcbcba",
		]);
		expect(rows(frame.stretch({ width: 4, height: 3, edges: 1 }))).toEqual(rows(frame));
		expect(rows(frame.stretch({ width: 2, height: 2, edges: 1 }))).toEqual(["aa", "aa"]);
	});

	test("takes each edge by its name, and none for the ones left out", () => {
		expect(rows(frame.stretch({ width: 6, height: 3, edges: { left: 3 } }))).toEqual([
			"abcaaa",
			"b..bbb",
			"abcaaa",
		]);
	});

	test("moves the anchor with the edge it is on", () => {
		let at = (x: number, y: number) =>
			new Bitmap({ width: 4, height: 4, palettes: PALETTES, anchor: { x, y } }).stretch({
				width: 8,
				height: 6,
				edges: 1,
			}).anchor;
		expect(at(4, 4)).toEqual({ x: 8, y: 6 });
		expect(at(0, 1)).toEqual({ x: 0, y: 1 });
		expect(at(2, 2)).toEqual({ x: 4, y: 3 });
	});

	test("refuses edges without a middle or without room", () => {
		expect(() => frame.stretch({ width: 9, height: 9, edges: 2 })).toThrow("leave no middle");
		expect(() => frame.stretch({ width: 1, height: 9, edges: 1 })).toThrow("do not fit");
		expect(() => frame.stretch({ width: 9, height: 9, edges: 0.5 })).toThrow("whole");
	});
});

describe("parse", () => {
	test("reads letters, or what stands for each color", () => {
		let palettes = { default: { body: "#86b43c" } };
		let bitmap = Bitmap.parse([".1 "], { palettes, keys: { 1: "body" } });
		expect([bitmap.get(0, 0), bitmap.get(1, 0), bitmap.get(2, 0)]).toEqual([null, "body", null]);
	});

	test("says which row is wrong", () => {
		expect(() => Bitmap.parse(["aa", "a"], { palettes: PALETTES })).toThrow("Row 1 has 1 of 2");
		expect(() => Bitmap.parse(["az"], { palettes: PALETTES })).toThrow("no color for z in row 0");
		expect(() => Bitmap.parse([], { palettes: PALETTES })).toThrow(RangeError);
	});
});

describe("JSON", () => {
	let bitmap = Bitmap.parse(["...", "aaa"], { palettes: PALETTES, anchor: { x: 1.5, y: 2 } });

	test("stores the finished pixels and every palette", () => {
		expect(stored(bitmap)).toEqual({
			version: 1,
			width: 3,
			height: 2,
			anchor: { x: 1.5, y: 2 },
			colors: ["a", "b", "c"],
			palettes: PALETTES,
			pixels: "AAAAAQEB",
		});
	});

	test("reads back the same bitmap, with the types that were asked for", () => {
		let read = unwrap(Bitmap.fromJSON(stored(bitmap), { colors: ["a"], palettes: ["red"] }));
		expectTypeOf(read).toEqualTypeOf<Bitmap<"a", "default" | "red">>();
		expect(read.toJSON()).toEqual(bitmap.toJSON());
		expect(read.recolor("red").toImage()).toEqual(bitmap.recolor("red").toImage());
	});

	test("stores a recolored bitmap as it looks, with its other palettes intact", () => {
		let read = unwrap(Bitmap.fromJSON(stored(bitmap.recolor({ a: "#000000" }))));
		expect(read.colors).toEqual({ ...NORMAL, a: "#000000" });
		expect(read.recolor("red").colors).toEqual(bitmap.recolor("red").colors);
	});

	test.each<[string, Record<string, unknown>, string]>([
		["another version", { version: 2 }, "version"],
		["no size", { width: 0 }, "width"],
		["a size too large", { width: 1e6, height: 1e6 }, "maxPixels"],
		["an anchor without numbers", { anchor: { x: "1", y: 0 } }, "anchor"],
		["palettes without default", { palettes: {} }, "default"],
		["a color that is not one", { palettes: { default: { a: "url(x)" } } }, "CSS color"],
		["a color that is not text", { palettes: { default: { a: 1 } } }, "palettes"],
		["too few pixels", { pixels: "AAAA" }, "pixels"],
		["text that is not base64", { pixels: "AAAA!!!!" }, "pixels"],
		["a color past the palette", { pixels: "AAAAAQH/" }, "color 255"],
	])("refuses %s", (_, change, message) => {
		let result = Bitmap.fromJSON({ ...stored(bitmap), ...change });
		expect(isFailure(result) && result.error.message).toContain(message);
	});

	test("keeps the colors when the keys of a palette change places", () => {
		let sorted = { default: { c: NORMAL.c, b: NORMAL.b, a: NORMAL.a }, red: PALETTES.red };
		let read = unwrap(Bitmap.fromJSON({ ...stored(bitmap), palettes: sorted }));
		expect(rows(read)).toEqual(rows(bitmap));
		expect(read.recolor("red").toImage()).toEqual(bitmap.recolor("red").toImage());
		expect(unwrap(Bitmap.fromJSON(stored(read))).toImage()).toEqual(bitmap.toImage());
	});

	test("stores colors named as numbers", () => {
		let palettes = { default: { body: "#ffffff", 2: "#ff0000", 1: "#00ff00" } };
		let drawing = Bitmap.parse(["b21"], { palettes, keys: { b: "body", 2: "2", 1: "1" } });
		let read = unwrap(Bitmap.fromJSON(stored(drawing)));
		expect([read.get(0, 0), read.get(1, 0), read.get(2, 0)]).toEqual(["body", "2", "1"]);
	});

	test.each([[undefined], [["a", "b"]], [["a", "b", "b"]], [["a", "b", "z"]], [["a", "b", 1]]])(
		"refuses the list of colors %j",
		(colors) => {
			let result = Bitmap.fromJSON({ ...stored(bitmap), colors });
			expect(isFailure(result) && result.error.message).toMatch(/^colors/);
		},
	);

	test.each([null, "text", [], 4])("refuses %j", (value) => {
		expect(isFailure(Bitmap.fromJSON(value))).toBe(true);
	});

	test("refuses a file without the palettes or colors asked for", () => {
		expect(isFailure(Bitmap.fromJSON(stored(bitmap), { palettes: ["blue"] }))).toBe(true);
		expect(isFailure(Bitmap.fromJSON(stored(bitmap), { colors: ["z"] }))).toBe(true);
	});

	test("reads a collection, or names the drawing at fault", () => {
		let file = stored({ one: bitmap, two: bitmap.flipX() });
		let art = unwrap(Bitmap.fromCollection(file, { names: ["one", "two"] }));
		expectTypeOf(art).toEqualTypeOf<Record<"one" | "two", Bitmap>>();
		expect(art.two.toJSON()).toEqual(bitmap.flipX().toJSON());
		let failures = [
			Bitmap.fromCollection(file, { names: ["three"] }),
			Bitmap.fromCollection({ ...file, two: {} }),
			Bitmap.fromCollection(file, { maxPixels: 11 }),
		].map((result) => (isFailure(result) ? result.error.message : ""));
		expect(failures[0]).toContain("three");
		expect(failures[1]).toMatch(/^two: version/);
		expect(failures[2]).toMatch(/^two: .*maxPixels 5/);
	});
});

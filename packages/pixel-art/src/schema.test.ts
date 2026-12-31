/**
 * Holds the JSON Schema to what the package writes and reads: every file it stores is valid, and a
 * file the schema refuses is one `fromJSON` refuses too, so another library can rely on either.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ValidateFunction } from "ajv/dist/2020.js";

import { isSuccess } from "@sdxc/result";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";

import SCHEMA from "../schemas/v1.json" with { type: "json" };

import { Bitmap } from "./bitmap.js";
import { Sprite } from "./sprite.js";

const AJV = new Ajv2020({ strictTypes: false, formats: {} }).addSchema(SCHEMA);
const PALETTES = { default: { a: "#102030", b: "#ff8000" }, red: { b: "red" } };
const BITMAP = new Bitmap({ width: 3, height: 1, palettes: PALETTES }).set(0, 0, "a");
const SPRITE = new Sprite({
	frames: { stand: BITMAP, low: BITMAP.clone().set(1, 0, "b") },
	animations: { idle: { frames: ["stand", "low"], duration: 100 } },
});

/** The check of one definition of the schema, or of the whole schema. */
function validator(definition?: string): ValidateFunction {
	let check = AJV.getSchema(definition ? `${SCHEMA.$id}#/$defs/${definition}` : SCHEMA.$id);
	if (check === undefined) throw new Error(`The schema has no ${definition}`);
	return check;
}

/** Goes through text, as a file does. */
function stored(value: unknown): Record<string, unknown> {
	return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

test.each([
	["Bitmap", BITMAP],
	["Bitmap", BITMAP.recolor("red").scale(5)],
	[
		"Bitmap",
		new Bitmap({
			width: 3,
			height: 1,
			palettes: {
				default: Object.fromEntries(Array.from({ length: 300 }, (_, n) => [`c${n}`, "#f00"])),
			},
		}),
	],
	["Sprite", SPRITE],
	["Sprite", new Sprite({ frames: { only: BITMAP } })],
	["BitmapCollection", { one: BITMAP, two: BITMAP.flipX() }],
	["SpriteCollection", { hero: SPRITE }],
])("accepts a stored %s", (definition, value) => {
	expect(validator(definition)(stored(value))).toBe(true);
	expect(validator()(stored(value))).toBe(true);
});

describe("agrees with fromJSON", () => {
	test.each<[string, Record<string, unknown>, boolean]>([
		["a field it does not know", { author: "someone" }, true],
		["an anchor outside", { anchor: { x: -4.5, y: 90 } }, true],
		["another version", { version: 2 }, false],
		["a size of 0", { width: 0 }, false],
		["a size with decimals", { width: 1.5 }, false],
		["no anchor", { anchor: undefined }, false],
		["palettes without default", { palettes: { red: {} } }, false],
		["a color that is not text", { palettes: { default: { a: 1 } } }, false],
		["no list of colors", { colors: undefined }, false],
		["a color listed twice", { colors: ["a", "a"] }, false],
		["a color listed as a number", { colors: ["a", 2] }, false],
		[
			"65536 colors",
			{
				colors: Array.from({ length: 65_536 }, (_, n) => `c${n}`),
				palettes: {
					default: Object.fromEntries(Array.from({ length: 65_536 }, (_, n) => [`c${n}`, "#f00"])),
				},
			},
			false,
		],
		["pixels that are not base64", { pixels: "A!AA" }, false],
		["pixels in the URL alphabet", { pixels: "A-_A" }, false],
	])("on a bitmap with %s", (_, change, valid) => {
		let file = stored({ ...stored(BITMAP), ...change });
		expect(validator("Bitmap")(file)).toBe(valid);
		expect(isSuccess(Bitmap.fromJSON(file))).toBe(valid);
	});

	test.each<[string, Record<string, unknown>, boolean]>([
		[
			"an animation without loop",
			{ animations: { idle: { frames: ["low"], duration: 0.5 } } },
			true,
		],
		["no animations", { animations: {} }, true],
		["the animations left out", { animations: undefined }, false],
		["no frames", { frames: {}, animations: {} }, false],
		["an animation without frames", { animations: { idle: { frames: [], duration: 1 } } }, false],
		["a duration of 0", { animations: { idle: { frames: ["low"], duration: 0 } } }, false],
		[
			"a loop that is not one",
			{ animations: { idle: { frames: ["low"], duration: 1, loop: 1 } } },
			false,
		],
	])("on a sprite with %s", (_, change, valid) => {
		let file = stored({ ...stored(SPRITE), ...change });
		expect(validator("Sprite")(file)).toBe(valid);
		expect(isSuccess(Sprite.fromJSON(file))).toBe(valid);
	});
});

test.each<[string, Record<string, unknown>]>([
	["pixels of another size", { pixels: "AQAAAAAA" }],
	["a pixel past the palette", { pixels: "AwAA" }],
	["a text that is not a color", { palettes: { default: { a: "nope", b: "red" } } }],
	["a list without a color of default", { colors: ["a"] }],
	["a palette with a color default lacks", { palettes: { ...PALETTES, blue: { c: "blue" } } }],
])("leaves %s to the reader", (_, change) => {
	let file = { ...stored(BITMAP), ...change };
	expect(validator("Bitmap")(file)).toBe(true);
	expect(isSuccess(Bitmap.fromJSON(file))).toBe(false);
});

test("leaves an animation of a frame that is missing to the reader", () => {
	let file = { ...stored(SPRITE), animations: { idle: { frames: ["fly"], duration: 1 } } };
	expect(validator("Sprite")(file)).toBe(true);
	expect(isSuccess(Sprite.fromJSON(file))).toBe(false);
});

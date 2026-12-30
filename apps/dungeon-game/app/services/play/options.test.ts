/**
 * The options survive the trip through the browser's storage, and anything damaged there gives the
 * options of a first visit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import {
	aidsOf,
	DEFAULT_OPTIONS,
	isSilenced,
	pickOption,
	readOptions,
	wantsVibration,
} from "./options";

test("reads back what was written", async () => {
	let options = { volume: 3, music: 7 };

	expect(await readOptions(JSON.stringify(options))).toEqual(options);
});

test.each([
	null,
	"",
	"{",
	"null",
	"[]",
	"7",
	"{}",
	'{"volume":"3"}',
	'{"volume":11}',
	'{"volume":-1}',
	'{"volume":null}',
])("gives a first visit's options for %j", async (stored) => {
	expect(await readOptions(stored)).toEqual(DEFAULT_OPTIONS);
});

test("a game an earlier version left switched off sounds again", async () => {
	expect(await readOptions('{"sound":false,"volume":8}')).toEqual(DEFAULT_OPTIONS);
});

test("a language the player picked is read back with the volume", async () => {
	expect(await readOptions('{"volume":3,"language":"es"}')).toEqual({
		volume: 3,
		music: 3,
		language: "es",
	});
});

test.each(['{"volume":3}', '{"volume":3,"language":"fr"}', '{"volume":3,"language":null}'])(
	"%s keeps its volume and leaves the language to the browser",
	async (stored) => {
		expect(await readOptions(stored)).toStrictEqual({ volume: 3, music: 3 });
	},
);

test("a damaged volume leaves the language picked", async () => {
	expect(await readOptions('{"volume":99,"language":"es"}')).toEqual({
		...DEFAULT_OPTIONS,
		language: "es",
	});
});

test("changing the volume leaves the language to the browser until one is picked", () => {
	let louder = pickOption(DEFAULT_OPTIONS, { name: "volume", value: "9" });

	expect(louder).toStrictEqual({ ...DEFAULT_OPTIONS, volume: 9 });
	expect(pickOption(louder, { name: "language", value: "es" })).toEqual({
		...DEFAULT_OPTIONS,
		volume: 9,
		language: "es",
	});
	expect(pickOption(louder, { name: "language", value: "fr" })).toBe(louder);
});

test("each control changes its own option", () => {
	let field = { name: "volume", value: "4" };

	expect(pickOption(DEFAULT_OPTIONS, field).volume).toBe(4);
	expect(pickOption(DEFAULT_OPTIONS, { ...field, value: "99" }).volume).toBe(10);
	expect(pickOption(DEFAULT_OPTIONS, { ...field, name: "hair", value: "long" })).toBe(
		DEFAULT_OPTIONS,
	);
});

test("the lessons learned are read back, and a first visit has none to read", async () => {
	expect(await readOptions('{"volume":3,"learned":["walk","swap"]}')).toStrictEqual({
		volume: 3,
		music: 3,
		learned: ["walk", "swap"],
	});
	expect(await readOptions('{"volume":3,"learned":["fly"]}')).toStrictEqual({
		volume: 3,
		music: 3,
	});
	expect(await readOptions('{"volume":3,"learned":[]}')).toStrictEqual({
		volume: 3,
		music: 3,
		learned: [],
	});
});

test("changing an option keeps the lessons learned", () => {
	let options = { volume: 3, music: 5, learned: ["walk"] } as const;

	expect(pickOption(options, { name: "volume", value: "4" })).toEqual({ ...options, volume: 4 });
});

test.each([
	['{"volume":10}', 5],
	['{"volume":2}', 2],
	['{"volume":0}', 0],
	['{"volume":8,"music":99}', 5],
	['{"volume":2,"music":9}', 9],
	['{"volume":8,"music":0}', 0],
])("%s has its music at %d", async (stored, music) => {
	expect((await readOptions(stored)).music).toBe(music);
});

test("the music has a volume of its own", () => {
	let quieter = pickOption(DEFAULT_OPTIONS, { name: "music", value: "2" });

	expect(quieter).toEqual({ ...DEFAULT_OPTIONS, music: 2 });
	expect(isSilenced({ ...quieter, volume: 0 })).toBe(false);
	expect(isSilenced({ volume: 0, music: 0 })).toBe(true);
});

test("the gamepad shakes until the player turns it off, and stays off", async () => {
	expect(wantsVibration(DEFAULT_OPTIONS)).toBe(true);
	let off = pickOption(DEFAULT_OPTIONS, { name: "vibration", value: "off" });

	expect(wantsVibration(await readOptions(JSON.stringify(off)))).toBe(false);
	expect(wantsVibration(pickOption(off, { name: "vibration", value: "on" }))).toBe(true);
});

test("a damaged vibration costs only itself", async () => {
	let options = await readOptions('{"volume":3,"music":2,"vibration":"no"}');

	expect(options).toStrictEqual({ volume: 3, music: 2 });
	expect(wantsVibration(options)).toBe(true);
});

test("the cheats of the look are kept, and are missing until somebody finds them", async () => {
	expect((await readOptions(JSON.stringify(DEFAULT_OPTIONS))).tricks).toBeUndefined();
	let tricks = { heads: true, greens: false };
	let found = await readOptions(JSON.stringify({ ...DEFAULT_OPTIONS, tricks }));

	expect(found.tricks).toStrictEqual(tricks);
	expect(pickOption(found, { name: "volume", value: "2" }).tricks).toStrictEqual(tricks);
});

test("a damaged cheat costs none of the options", async () => {
	let options = await readOptions('{"volume":3,"music":2,"tricks":"all"}');

	expect(options).toStrictEqual({ volume: 3, music: 2 });
});

test("the panel of how well the game runs is off until it is kept on, and a damaged one costs only itself", async () => {
	let read = async (kept: object) => (await readOptions(JSON.stringify(kept))).gauge;

	expect((await readOptions(null)).gauge).toBeUndefined();
	expect(await read({ volume: 3, music: 2 })).toBeUndefined();
	expect(await read({ volume: 3, music: 2, gauge: true })).toBe(true);
	expect(await readOptions('{"volume":3,"music":2,"gauge":"yes"}')).toStrictEqual({
		volume: 3,
		music: 2,
	});
});

test("the size of the texts and the color of the warnings are each kept apart", async () => {
	let picked = pickOption(DEFAULT_OPTIONS, { name: "words", value: "large" });
	picked = pickOption(picked, { name: "colors", value: "blue" });

	expect(await readOptions(JSON.stringify(picked))).toMatchObject({
		words: "large",
		colors: "blue",
	});
	expect(pickOption(picked, { name: "colors", value: "plaid" })).toBe(picked);
	let read = await readOptions(JSON.stringify({ ...picked, colors: "plaid" }));
	expect(read.colors).toBeUndefined();
	expect(read.words).toBe("large");
});

test("the aids are off until they are turned on, one by one, and a damaged list costs only itself", async () => {
	expect(aidsOf(await readOptions('{"volume":3,"music":2}'))).toEqual({
		warnings: false,
		fires: false,
	});
	let helped = pickOption(DEFAULT_OPTIONS, { name: "warnings", value: "on" });
	let read = await readOptions(JSON.stringify(helped));
	expect(aidsOf(read)).toEqual({ warnings: true, fires: false });
	expect(aidsOf(pickOption(read, { name: "warnings", value: "off" })).warnings).toBe(false);
	expect(await readOptions('{"volume":3,"music":2,"aids":7}')).toStrictEqual({
		volume: 3,
		music: 2,
	});
});

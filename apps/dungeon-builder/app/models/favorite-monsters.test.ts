/**
 * Pins that the favorites stay where the player put them, and that whatever the browser gives back the bar
 * has something to show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import { FavoriteMonsters } from "./favorite-monsters";

/** The entry they are kept in. */
const KEY = "dungeon-builder-favorites";

let kept: Map<string, string>;
let storage: Storage;

beforeEach(() => {
	kept = new Map();
	storage = {
		get length() {
			return kept.size;
		},
		clear: () => kept.clear(),
		getItem: (key) => kept.get(key) ?? null,
		key: (index) => [...kept.keys()][index] ?? null,
		removeItem: (key) => void kept.delete(key),
		setItem: (key, value) => void kept.set(key, value),
	};
});

/** The favorites as a page that has just opened reads them. */
function openAgain(): FavoriteMonsters {
	return new FavoriteMonsters(() => storage);
}

describe("FavoriteMonsters", () => {
	test("begin with three monsters and a free place", () => {
		expect(openAgain().places).toEqual(["goblin", "skeleton", "troll", null]);
	});

	test("keep the others in place when one is taken off, also on another day", () => {
		openAgain().unpin("skeleton");
		expect(openAgain().places).toEqual(["goblin", null, "troll", null]);
		openAgain().pin("skeleton");
		expect(openAgain().places).toEqual(["goblin", "skeleton", "troll", null]);
	});

	test("ask for a place when there is none free, and take the one they are given", () => {
		kept.set(KEY, JSON.stringify(["goblin", "skeleton", null, null]));
		let favorites = openAgain();
		expect(favorites.pin("troll", 0)).toBe(true);
		expect(favorites.places).toEqual(["troll", "skeleton", null, null]);
		expect(favorites.pin("goblin", -1)).toBe(false);
		expect(favorites.places).toEqual(["troll", "skeleton", null, null]);
	});

	test("may be all empty when the player wants them so", () => {
		for (let species of ["goblin", "skeleton", "troll"] as const) openAgain().unpin(species);
		expect(openAgain().places).toEqual([null, null, null, null]);
	});

	test.each([
		"",
		"{",
		"7",
		"[]",
		'["goblin"]',
		'["goblin","goblin",null,null]',
		'["dragon",null,null,null]',
		"[1,2,3,4]",
	])("are the first three when the browser has %j", (value) => {
		kept.set(KEY, value);
		expect(openAgain().places).toEqual(["goblin", "skeleton", "troll", null]);
	});

	test("last as long as the page when the browser keeps nothing", () => {
		let favorites = new FavoriteMonsters(() => {
			throw new Error("blocked");
		});
		favorites.unpin("goblin");
		expect(favorites.places).toEqual([null, "skeleton", "troll", null]);
	});
});

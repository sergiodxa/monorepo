/**
 * Changing which button casts each spell from the pause: two places picked in a row change with each other,
 * training included, and one press too many changes nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, expect, test, vi } from "vitest";

import { startGame } from "~/app/test/game";

import type { Play } from "./play";

import { SpellPlaces } from "./spell-places";

/** What the page was asked to do. */
const SAVE = vi.fn();
const SOUND = vi.fn();

/** A character with two spells and a free place, and the list of them. */
function setUp() {
	let engine = startGame(7);
	let { magic } = engine.progress;
	magic.slots = [
		{ spell: "spark", level: 9, uses: 4 },
		{ spell: "storm", level: 2, uses: 1 },
		null,
	];
	let places = new SpellPlaces({
		engine,
		playthrough: { save: SAVE },
		sounds: { play: SOUND },
		update: async () => {},
	} as unknown as Play);
	return { magic, places, spells: () => magic.slots.map((slot) => slot?.spell ?? null) };
}

beforeEach(() => vi.clearAllMocks());

test("two spells change buttons with all their training", () => {
	let { magic, places, spells } = setUp();
	places.press(0);
	expect(places.picked).toBe(0);
	expect(spells()).toEqual(["spark", "storm", null]);
	places.press(1);

	expect(spells()).toEqual(["storm", "spark", null]);
	expect(magic.slots[1]).toEqual({ spell: "spark", level: 9, uses: 4 });
	expect([places.picked, places.shown]).toEqual([null, 1]);
	expect(SAVE).toHaveBeenCalledOnce();
});

test("a spell goes to a free button, which cannot be picked by itself", () => {
	let { places, spells } = setUp();
	places.press(2);
	expect(places.picked).toBeNull();
	expect(SOUND).toHaveBeenCalledWith("refuse", 0.4);

	places.press(1);
	places.press(2);
	expect(spells()).toEqual(["spark", null, "storm"]);
});

test("pressing the same one twice, or leaving with it picked, changes nothing", () => {
	let { places, spells } = setUp();
	places.press(1);
	places.press(1);
	expect(places.picked).toBeNull();
	places.press(0);
	places.open();
	places.press(1);

	expect(spells()).toEqual(["spark", "storm", null]);
	expect(SAVE).not.toHaveBeenCalled();
});

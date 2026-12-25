/**
 * The life of a boss on the screen: only a boss that guards the stairs shows it, once it is awake, and it
 * stays apart from the rest of the status on every kind of screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { FoeSpecies } from "~/app/services/game/types";

import { GLYPHS } from "~/resources/art/pixel-font";

import { createFight } from "../../test/foes";

import { bossBarArea, bossNames, bossShown } from "./boss-bar";
import { layHud, panelsOf } from "./hud-layout";
import { translatorFor } from "./language";
import { widthOf } from "./lettering";

/** A fight with a foe that has noticed the character, or not yet. */
function meet(species: FoeSpecies, awake = true) {
	return createFight([species], { awake, floor: 14 });
}

test("only a boss that guards stairs shows its life, and only once it is awake", () => {
	expect(bossShown(meet("minotaur"))?.species).toBe("minotaur");
	expect(bossShown(meet("minotaur", false))).toBeNull();
	expect(bossShown(meet("skeleton"))).toBeNull();
	expect(bossShown(meet("forerunner"))).toBeNull();
	let { room } = meet("minotaur");
	expect(bossShown({ place: "town", room })).toBeNull();
});

describe.each([
	["wide", 427],
	["wide", 300],
	["wide", 230],
	["sideways", 316],
	["sideways", 222],
	["upright", 146],
	["upright", 106],
] as const)("on a %s screen of %i units", (shape, width) => {
	let layout = layHud(shape, width);
	let game = meet("minotaur");
	let room = game.room;
	game.rooms = Array.from({ length: 56 }, (_, id) => ({
		...room,
		id,
		at: { x: id % 8, y: Math.floor(id / 8) },
	}));

	test("the bar is inside and apart from the rest of the status", () => {
		let bar = bossBarArea(game, layout)!;
		expect(bar.left).toBeGreaterThanOrEqual(0);
		expect(bar.right).toBeLessThanOrEqual(width);
		for (let { bottom, left, right, top } of panelsOf(game, layout)) {
			let isApart =
				bar.right <= left || bar.left >= right || bar.bottom <= top || bar.top >= bottom;
			expect(isApart).toBe(true);
		}
	});

	test.each(["en", "es"] as const)("every name fits over it in %s", (language) => {
		let bar = bossBarArea(game, layout)!;
		for (let name of Object.values(bossNames(translatorFor(language)))) {
			expect(widthOf(name) + 2).toBeLessThanOrEqual(bar.right - bar.left);
			expect(name.charAt(0)).toBe(name.charAt(0).toUpperCase());
			for (let letter of name) expect(GLYPHS).toHaveProperty([letter]);
		}
	});
});

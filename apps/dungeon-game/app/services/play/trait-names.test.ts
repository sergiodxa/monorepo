/**
 * The names over a champion: the game's letters can write every one of them, short enough to be read
 * while the fight begins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { TRAITS } from "~/app/services/game/foes/traits";
import { GLYPHS } from "~/resources/art/pixel-font";
import en from "~/resources/locales/world/en";
import es from "~/resources/locales/world/es";

import { widthOf } from "./lettering";
import { TRAIT_COLORS } from "./trait-names";

describe.each([
	["English", en.traits],
	["Spanish", es.traits],
])("in %s", (_, names) => {
	test.each(TRAITS)("the name of %s is short and has all its letters", (trait) => {
		let name = names[trait];

		expect(Array.from(name).every((letter) => GLYPHS[letter] !== undefined)).toBe(true);
		expect(widthOf(name)).toBeLessThan(60);
	});
});

test("each trait has a color of its own", () => {
	expect(new Set(Object.values(TRAIT_COLORS)).size).toBe(TRAITS.length);
});

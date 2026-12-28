/**
 * Checks how a hit that does better or worse than usual is told: a word the first times, a color and a
 * sound always, and a page of the journal with only what the player has seen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GameEvent } from "~/app/services/game/types";
import type { Lore } from "~/app/services/game/weaknesses";

import { startGame } from "~/app/test/game";
import { GLYPHS } from "~/resources/art/pixel-font";

import { Effects, WORD_TIME } from "./effects";
import { soundOf } from "./event-sounds";
import { LANGUAGES, translatorFor } from "./language";
import { widthOf } from "./lettering";
import { lorePage, saidBy, VERDICT_COLORS, verdictNames } from "./verdicts";

/** A hit that did better or worse, on a wolf. */
function told(kind: GameEvent["kind"], isSaid = true): GameEvent {
	return { kind, x: 40, y: 60, species: "wolf", isSaid };
}

describe("over the foe", () => {
	test("a word shows the first times only, and the color goes on", () => {
		let effects = new Effects();
		effects.react([told("weak")]);
		expect(effects.words).toMatchObject([{ species: "wolf", verdict: "weak" }]);

		let later = new Effects();
		later.react([told("weak", false)]);
		expect(later.words).toEqual([]);
		expect(later.bits.map(({ paint }) => paint)).toContain(VERDICT_COLORS.weak);
	});

	test("a word takes the place of the one its foe had, and leaves on its own", () => {
		let effects = new Effects();
		effects.react([told("weak"), told("resisted"), { ...told("immune"), x: 120 }]);
		expect(effects.words.map(({ verdict }) => verdict)).toEqual(["resists", "immune"]);
		let game = startGame(1);
		effects.step(game, WORD_TIME / 2);
		expect(effects.words).toHaveLength(2);
		effects.step(game, WORD_TIME);
		expect(effects.words).toEqual([]);
	});

	test("nothing else says a word", () => {
		expect(saidBy(told("hit"))).toBeNull();
		expect(saidBy(told("immune"))).toBe("immune");
	});

	test("each has a color and a sound of its own", () => {
		let game = startGame(1);
		let sounds = (["weak", "resisted", "immune"] as const).map(
			(kind) => soundOf(told(kind, false), game)?.[0],
		);
		expect(sounds).toEqual(["weak", "resisted", "immune"]);
		expect(new Set(Object.values(VERDICT_COLORS)).size).toBe(3);
	});
});

describe("in words", () => {
	test.each(LANGUAGES)("each is short and has all its letters in %s", (language) => {
		for (let name of Object.values(verdictNames(translatorFor(language)))) {
			expect(Array.from(name).every((letter) => GLYPHS[letter] !== undefined)).toBe(true);
			expect(widthOf(name)).toBeLessThan(60);
		}
	});

	test("the journal tells only what was found out", () => {
		let t = translatorFor("en");
		let wolf: Lore = { species: "wolf", weak: ["fire"], resists: ["ice", "wind"], immune: [] };
		expect(lorePage(t, wolf)).toEqual({
			name: "Wolf",
			weakness: "fire",
			about: "Weak to fire damage. Resists ice and wind damage.",
		});
		expect(lorePage(t, { species: "talos", weak: [], resists: [], immune: ["fire"] })).toEqual({
			name: "Talos",
			weakness: "?",
			about: "The Bronze Giant. Immune to fire damage. You have not found what it is weak to yet.",
		});
		expect(
			lorePage(translatorFor("es"), { species: "wasp", weak: ["ice"], resists: [], immune: [] })
				.about,
		).toBe("Débil al daño de hielo.");
	});
});

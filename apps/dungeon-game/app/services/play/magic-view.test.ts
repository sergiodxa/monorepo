/**
 * The buttons of the spells show what the rules say: nothing for a free place, a ring for a wait or a
 * chant, and off while the spell cannot be cast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Magic } from "~/app/services/game/magic/magic";
import { learnSpell, magicStatsOf, noMagic } from "~/app/services/game/magic/progress";
import { SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";

import { translatorFor } from "./language";
import { MagicSigns } from "./magic-hud";
import { effectText, improvedText, nextText, spellName } from "./magic-texts";
import { hasSpells, spellsOf } from "./magic-view";

/** The magic of somebody who knows some spells. */
function magicWith(...spells: Parameters<typeof learnSpell>[1][]): Magic {
	let progress = noMagic();
	for (let spell of spells) learnSpell(progress, spell);
	return new Magic(progress, magicStatsOf(0));
}

test("nobody without a spell has anything to show", () => {
	expect(hasSpells(noMagic())).toBe(false);
	expect(spellsOf(magicWith())).toEqual([null, null, null]);
	expect(hasSpells(magicWith("spark").progress)).toBe(true);
});

test("a spell is ready with mana for it, and off without", () => {
	let magic = magicWith("fireball");
	expect(spellsOf(magic)[0]).toEqual({ spell: "fireball", ready: true, ring: null });
	magic.mana = 0;
	expect(spellsOf(magic)[0]).toMatchObject({ ready: false, ring: null });
});

test("the ring follows a chant by steps", () => {
	let magic = magicWith("spark", "meteor");
	magic.chant = { slot: 1, spell: "meteor", time: 0.51, length: 1 };
	expect(spellsOf(magic).map((one) => one?.ring)).toEqual([null, 0.5, undefined]);
});

test("a refused spell shows it for a moment", () => {
	let signs = new MagicSigns();
	signs.react([
		{ kind: "no-mana", spell: "spark", x: 0, y: 0 },
		{ kind: "cooling", spell: "storm", x: 0, y: 0 },
	]);
	expect(signs).toMatchObject({ early: { spell: "storm" } });
	expect(signs.short).toBeGreaterThan(0);
	signs.step(1);
	expect(signs).toMatchObject({ early: null, short: 0 });
});

describe.each(["en", "es"] as const)("in %s", (language) => {
	let t = translatorFor(language);

	test.each(SPELLS)("%s has a text for each effect it gains", (spell) => {
		expect(spellName(t, spell)).not.toContain("magic.");
		for (let { effect } of SPELLBOOK[spell].improvements) {
			expect(effectText(t, spell, effect)).toMatch(/^[A-Z].*\.$/);
		}
	});
});

test("tells what comes next, and what just came", () => {
	let t = translatorFor("en");
	expect(nextText(t, { spell: "spark", level: 1, uses: 0 })).toBe(
		"At level 5: It stuns for a moment.",
	);
	expect(nextText(t, { spell: "spark", level: 10, uses: 0 })).toContain("all its effects");
	let event = { kind: "improved", spell: "spark", x: 0, y: 0 } as const;
	expect(improvedText(t, { ...event, level: 4 })).toBe("Spark is now level 4.");
	expect(improvedText(t, { ...event, level: 5, effect: "stun" })).toBe(
		"Spark is now level 5. It stuns for a moment.",
	);
});

/**
 * The buttons of the spells show what the rules say: nothing for a free place, a ring for a wait or a
 * chant, and off while the spell cannot be cast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "~/app/services/game/engine";

import { createAlly } from "~/app/services/game/allies/state";
import { Magic } from "~/app/services/game/magic/magic";
import { learnSpell, magicStatsOf, noMagic } from "~/app/services/game/magic/progress";
import { SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { createFight } from "~/app/test/foes";
import { startGame } from "~/app/test/game";

import { translatorFor } from "./language";
import { MagicSigns } from "./magic-hud";
import { effectText, improvedText, nextText, spellName } from "./magic-texts";
import { hasSpells, sendsOf, spellsOf } from "./magic-view";

/** A game of somebody who knows some spells. */
function gameWith(...spells: Parameters<typeof learnSpell>[1][]): Game {
	let progress = noMagic();
	for (let spell of spells) learnSpell(progress, spell);
	let game = startGame(7);
	Object.assign(game, { magic: new Magic(progress, magicStatsOf(0)) });
	return game;
}

test("nobody without a spell has anything to show", () => {
	expect(hasSpells(noMagic())).toBe(false);
	expect(spellsOf(gameWith())).toEqual([null, null, null]);
	expect(hasSpells(gameWith("spark").magic.progress)).toBe(true);
});

test("a spell is ready with mana for it, and off without", () => {
	let game = gameWith("fireball");
	expect(spellsOf(game)[0]).toEqual({ spell: "fireball", ready: true, ring: null, sends: false });
	game.magic.mana = 0;
	expect(spellsOf(game)[0]).toMatchObject({ ready: false, ring: null });
});

test("the ring follows a chant by steps", () => {
	let game = gameWith("spark", "meteor");
	game.magic.chant = { slot: 1, spell: "meteor", time: 0.51, length: 1 };
	expect(spellsOf(game).map((one) => one?.ring)).toEqual([null, 0.5, undefined]);
});

test("the button of an ally that stands sends it while there is a foe, with or without mana", () => {
	let game = createFight([{ species: "skeleton", at: { x: 160, y: 100 } }]);
	learnSpell(game.progress.magic, "golem");
	expect(spellsOf(game)[0]).toMatchObject({ sends: false });
	game.allies.push(createAlly("golem", { x: 175, y: 160 }));
	game.magic.mana = 0;
	expect(spellsOf(game)[0]).toEqual({ spell: "golem", ready: true, ring: null, sends: true });
	expect(sendsOf(game)).toEqual(["golem", null, null]);
	game.room.foes = [];
	expect(spellsOf(game)[0]).toMatchObject({ ready: false, sends: false });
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

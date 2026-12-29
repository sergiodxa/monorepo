/**
 * The skeletons, goblins and orcs with a trade, played through the steps of the game: the same trade fights alike on every
 * people, groups join trades, and each does the one thing its trade is known by.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { FoeSpecies } from "../../types";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { isAfraid } from "../../foes/fear";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";

import { TRADES_SPECIES } from "./species";

/** The ones with a spear. */
const LANCERS = ["skeleton-lancer", "goblin-lancer", "orc-lancer"] as const;

describe("the ones with a spear", () => {
	test.each(LANCERS)("the %s reaches far ahead and nothing to its sides", (species) => {
		let far = createFight([{ species, at: { x: 160, y: 110 } }], { awake: true });
		run(far, 4, { until: () => far.hero.armor.condition < 1 });
		expect(far.hero.armor.condition).toBeLessThan(1);

		let game = createFight([{ species, at: { x: 160, y: 115 } }], { awake: true });
		run(game, 3, {
			until: () => firstFoe(game).action.kind === "windup" && firstFoe(game).action.time > 0.45,
		});
		game.hero.x += 26;
		run(game, 0.9, { until: () => firstFoe(game).action.kind === "rest" });
		expect(firstFoe(game).action.kind).toBe("rest");
		expect(game.hero.armor.condition).toBe(1);
	});
});

test("the goblin with a shield runs once its lid breaks, and comes back later", () => {
	let game = createFight(["goblin-shield"], { awake: true });
	let foe = firstFoe(game);
	run(game, 0.1);
	expect(isAfraid(foe)).toBe(false);
	foe.shield = 0;
	run(game, 0.1);
	expect(isAfraid(foe)).toBe(true);
	run(game, 4);
	expect(isAfraid(foe)).toBe(false);
});

test("the orc mage mends and rouses the others with its chant", () => {
	let game = createFight(
		[
			{ species: "orc", at: { x: 160, y: 60 } },
			{ species: "orc-mage", at: { x: 60, y: 60 } },
		],
		{ at: { x: 250, y: 190 }, awake: true },
	);
	let [orc] = game.room.foes;
	orc!.armor.condition = 0.2;
	run(game, 4, { until: () => mindOf(orc!).roused > 0 });
	expect(mindOf(orc!).roused).toBeGreaterThan(0);
	expect(orc!.armor.condition).toBeGreaterThan(0.2);
});

test("the second blow of the orc warrior follows the first", () => {
	let game = createFight(["orc-warrior"], { awake: true });
	let foe = firstFoe(game);
	run(game, 5, { until: () => foe.action.kind === "act" });
	expect(foe.action).toMatchObject({ move: "cleaver-cut" });
	run(game, 1, { until: () => foe.action.kind === "windup" });
	expect(foe.action).toMatchObject({ move: "cleaver-drop" });
});

test("every one with a trade waits on some floor of the five strata, and none on the first three of each", () => {
	let world = newWorld({ seed: 3, run: "a" });
	let folk = new Set<FoeSpecies>(TRADES_SPECIES);
	let met = new Set<FoeSpecies>();
	for (let floor = 1; floor <= 75; floor++) {
		let kinds = CAST.partiesOf(stratumOf(3, floor, world), floor).flatMap(({ species }) => species);
		let found = kinds.filter((one) => folk.has(one));
		if (floor % 15 >= 1 && floor % 15 <= 3) expect(found).toEqual([]);
		for (let one of found) met.add(one);
	}
	expect([...met].sort()).toEqual([...TRADES_SPECIES].sort());
});

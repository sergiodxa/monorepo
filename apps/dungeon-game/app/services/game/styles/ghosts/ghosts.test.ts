/**
 * The ghosts that go through walls, played through the steps of the game: where each comes out, what it leaves there, and
 * what only one of them does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe, FoeSpecies } from "../../types";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";

import { ASHES } from "./cinder-ghost";
import { GHOSTS_SPECIES } from "./species";

/** A ghost that has just come out of the wall beside the character. */
function comeOut(species: FoeSpecies): { game: Game; foe: Foe } {
	let game = createFight([{ species, at: { x: 60, y: 140 } }], { at: { x: 36, y: 140 } });
	let foe = firstFoe(game);
	run(game, 1, { until: () => mindOf(foe).marks.length > 0 });
	expect(mindOf(foe).marks[0]).toMatchObject({ isWay: true, hugs: true });
	expect(run(game, 2, { until: () => !mindOf(foe).hidden })).toContain("emerged");
	return { game, foe };
}

describe("a ghost", () => {
	test.each([
		["castaway", "oar"],
		["cinder-ghost", "last-flame"],
		["ghost-knight", "salute-cut"],
	] as const)("the %s comes out of the wall with a light ahead, and attacks", (species, move) => {
		let { game, foe } = comeOut(species);
		run(game, 1.2, { until: () => foe.action.kind === "windup" });
		expect(foe.action).toMatchObject({ move });
	});
});

test("the castaway leaves a puddle where it comes out, and its oar leaves the character slow", () => {
	let { game } = comeOut("castaway");
	run(game, 0.05);
	expect(game.room.leavings).toMatchObject([{ kind: "puddle" }]);
	run(game, 2, { until: () => game.hero.slowed > 0 });
	expect(game.hero.slowed).toBeGreaterThan(0);
});

describe("the cinder ghost", () => {
	test("leaves a fire where it comes out", () => {
		let { game, foe } = comeOut("cinder-ghost");
		run(game, 0.05);
		expect(mindOf(foe).marks.map(({ kind }) => kind)).toContain("fire");
	});

	test("loses its flame when water reaches it", () => {
		let { game, foe } = comeOut("cinder-ghost");
		run(game, 1, { until: () => foe.action.kind === "windup" });
		game.strikeFoe(foe, { power: 0.01, direction: { x: 0, y: -1 }, damage: "water" });
		expect(foe.action.kind).not.toBe("windup");
		expect(mindOf(foe).cooldowns.get("last-flame")).toBe(ASHES.out);
	});
});

test("the ghost knight answers a blow to its front while it keeps guard", () => {
	let game = createFight([{ species: "ghost-knight", at: { x: 160, y: 120 } }], { awake: true });
	let foe = firstFoe(game);
	Object.assign(mindOf(foe), { hidden: false });
	mindOf(foe).cooldowns.set("post-in", 60);
	mindOf(foe).cooldowns.set("salute-cut", 60);
	run(game, 4, { until: () => foe.action.kind === "act" });
	expect(foe.action).toMatchObject({ move: "old-watch" });
	foe.facing = "down";
	game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 }, damage: "blunt" });
	run(game, 0.6, { until: () => foe.action.kind === "windup" });
	expect(foe.action).toMatchObject({ kind: "windup", move: "watch-answer" });
});

test("every ghost waits on some floor of the five strata, and none on the first three of each", () => {
	let world = newWorld({ seed: 3, run: "a" });
	let ghosts = new Set<FoeSpecies>(GHOSTS_SPECIES);
	let met = new Set<FoeSpecies>();
	for (let floor = 1; floor <= 75; floor++) {
		let kinds = CAST.partiesOf(stratumOf(3, floor, world), floor).flatMap(({ species }) => species);
		let found = kinds.filter((one) => ghosts.has(one));
		if (floor % 15 >= 1 && floor % 15 <= 3) expect(found).toEqual([]);
		for (let one of found) met.add(one);
	}
	expect([...met].sort()).toEqual([...GHOSTS_SPECIES].sort());
});

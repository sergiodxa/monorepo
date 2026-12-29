/**
 * The golems besides the one of stone, played through the steps of the game: mud that changes with water and fire, plates
 * that lightning loosens, and crystal that sends spells back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { DamageType } from "../../damage";
import type { Game } from "../../engine";
import type { Foe, FoeSpecies } from "../../types";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";
import { craftOf } from "../crafts";

import { mudOf } from "./craft";
import { PRISM } from "./crystal-golem";
import { LOOSE_PLATES } from "./iron-golem";
import { MUD } from "./mud-golem";
import { sendsBack } from "./prism";
import { GOLEMS_SPECIES } from "./species";

/** Lands a light hit of a type on a foe from below. */
function hit(game: Game, foe: Foe, damage: DamageType, power = 0.01): void {
	game.strikeFoe(foe, { power, direction: { x: 0, y: -1 }, damage });
}

/** What is left of a hit of a type once the golem has answered it, for each point of power. */
function shareOf(game: Game, foe: Foe, damage: DamageType): number {
	let coming = { power: 1, direction: { x: 0, y: -1 }, damage };
	return craftOf(foe.species)?.take?.(game, foe, coming)?.power ?? 0;
}

describe("the mud golem", () => {
	test("is soft for a while after water", () => {
		let game = createFight(["mud-golem"], { awake: true });
		let foe = firstFoe(game);
		hit(game, foe, "water");
		expect(mudOf(foe)).toBe("soft");
		expect(shareOf(game, foe, "slash")).toBe(MUD.soft.takes);
		run(game, MUD.soft.lasts + 1);
		expect(mudOf(foe)).toBeNull();
		expect(mindOf(foe).haste).toBe(1);
	});

	test("is baked by fire, without burning, until a blunt blow cracks it", () => {
		let game = createFight(["mud-golem"], { awake: true });
		let foe = firstFoe(game);
		game.strikeFoe(foe, {
			power: 0.01,
			direction: { x: 0, y: -1 },
			damage: "fire",
			effects: { burn: 3 },
		});
		expect(foe.burning).toBe(0);
		expect(mindOf(foe).phase).toBe(1);
		expect(shareOf(game, foe, "slash")).toBe(MUD.baked.takes);
		expect(shareOf(game, foe, "blunt")).toBe(MUD.baked.blunt);
		expect(mudOf(foe)).toBeNull();
		expect(mindOf(foe).phase).toBe(0);
	});

	test("slows with its blows unless it is baked, when they are harder", () => {
		let game = createFight(["mud-golem"], { awake: true });
		let foe = firstFoe(game);
		let blow = { power: 1, direction: { x: 0, y: 1 }, effects: { slow: 1.4 } };
		let craft = craftOf("mud-golem")!;
		expect(craft.land!(game, foe, blow)).toEqual(blow);
		hit(game, foe, "fire");
		expect(craft.land!(game, foe, blow)).toMatchObject({
			power: MUD.baked.harder,
			effects: { slow: 0 },
		});
	});
});

test("lightning leaves the plates of the iron golem hanging, and a blade does not", () => {
	let game = createFight(["iron-golem"], { awake: true });
	let foe = firstFoe(game);
	hit(game, foe, "slash");
	expect(foe.shield).toBeGreaterThan(LOOSE_PLATES);
	hit(game, foe, "lightning");
	expect(foe.shield).toBeLessThanOrEqual(LOOSE_PLATES);
});

describe("the crystal golem", () => {
	test("sends back a spell from its front, and needs a moment for the next", () => {
		let game = createFight(["crystal-golem"], { awake: true });
		let foe = firstFoe(game);
		foe.facing = "down";
		let up = { x: 0, y: -1 };
		expect(sendsBack(foe, { x: 0, y: 1 })).toBe(false);
		expect(sendsBack(foe, up)).toBe(true);
		expect(sendsBack(foe, up)).toBe(false);
		mindOf(foe).cooldowns.clear();
		foe.action = { kind: "rest", time: 0, length: 1 };
		expect(sendsBack(foe, up)).toBe(false);
	});

	test("sends nothing back while it has noticed nobody", () => {
		let foe = firstFoe(createFight([{ species: "crystal-golem", at: { x: 160, y: 60 } }]));
		foe.facing = "down";
		expect(sendsBack(foe, { x: 0, y: -1 })).toBe(false);
	});

	test("takes little from magic and more from any weapon", () => {
		let game = createFight(["crystal-golem"]);
		let foe = firstFoe(game);
		expect(shareOf(game, foe, "ice")).toBe(PRISM.magic);
		expect(shareOf(game, foe, "slash")).toBe(PRISM.weapons);
	});
});

test("every golem waits on some floor of the five strata, and none on the first three of each", () => {
	let world = newWorld({ seed: 3, run: "a" });
	let golems = new Set<FoeSpecies>(GOLEMS_SPECIES);
	let met = new Set<FoeSpecies>();
	for (let floor = 1; floor <= 75; floor++) {
		let kinds = CAST.partiesOf(stratumOf(3, floor, world), floor).flatMap(({ species }) => species);
		let found = kinds.filter((one) => golems.has(one));
		if (floor % 15 >= 1 && floor % 15 <= 3) expect(found).toEqual([]);
		for (let one of found) met.add(one);
	}
	expect([...met].sort()).toEqual([...GOLEMS_SPECIES].sort());
});

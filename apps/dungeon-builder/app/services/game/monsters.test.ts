/**
 * What monsters do, played with the real rules: guarding, fighting, healing at a nest, growing and dying.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { CORRIDOR, Lab } from "~/app/test/simulation";

import type { ClassId, SpeciesId } from "./types";

import { SPECIES } from "./balance";

/** A monster in the middle of the corridor and somebody coming at it. */
function duel(species: SpeciesId, ...party: ClassId[]): Lab {
	let lab = new Lab(`duel ${species}`);
	lab.draw(12, [CORRIDOR]);
	lab.must({ do: "summon", species, x: 7, y: 12 });
	if (party.length > 0) lab.let(...party);
	return lab;
}

/** The average damage a class deals to a species in a fight. */
function averageBlow(species: SpeciesId, id: ClassId): number {
	let lab = duel(species, id);
	for (let one of [...lab.inside.world.monsters, ...lab.inside.world.adventurers]) {
		one.maxHealth = one.health = 100_000;
	}
	let blows = lab
		.play(60)
		.flatMap((event) =>
			event.type === "struck" && event.target.startsWith("m") ? [event.damage] : [],
		);
	return blows.reduce((sum, damage) => sum + damage, 0) / blows.length;
}

describe("guarding", () => {
	test("stays around its post while nobody comes", () => {
		let lab = duel("goblin");
		for (let second = 0; second < 60; second++) {
			lab.play(1);
			let [goblin] = lab.world.monsters;
			expect(Math.abs((goblin?.x ?? 0) - 7.5)).toBeLessThan(1.5);
			expect(goblin?.intent).toBe("guard");
		}
	});

	test("fights who comes near, facing them, and both trade blows", () => {
		let lab = duel("goblin", "warrior");
		lab.until(() => lab.world.monsters[0]?.pose === "attack");
		expect(lab.world.monsters[0]).toMatchObject({ intent: "fight", direction: "x-" });
		lab.play(3);
		let [warrior] = lab.world.adventurers;
		expect(warrior).toMatchObject({ intent: "fight", direction: "x+" });
		expect(warrior?.health).toBeLessThan(warrior?.maxHealth ?? 0);
	});

	test("gives up on those who get far from its post", () => {
		let lab = duel("goblin", "thief");
		lab.until(() => lab.world.monsters[0]?.intent === "fight");
		lab.inside.world.groups[0]!.courage = 0;
		lab.inside.world.groups[0]!.fleeing = true;
		lab.next("ended");
		lab.play(12);
		expect(lab.world.monsters[0]?.intent).toBe("guard");
		expect(Math.abs((lab.world.monsters[0]?.x ?? 0) - 7.5)).toBeLessThan(1.5);
	});
});

describe("a nest", () => {
	test("a wounded monster goes back to it, heals and returns to its post", () => {
		let lab = new Lab("nest");
		lab.draw(12, [CORRIDOR, "       ...", "       .N.", "       ..."]);
		lab.must({ do: "summon", species: "goblin", x: 5, y: 12 });
		let [goblin] = lab.inside.world.monsters;
		if (!goblin) throw new Error("There is no goblin");
		goblin.health = 5;
		lab.until(() => goblin.intent === "rest");
		expect(lab.next("healed")).toMatchObject({ target: goblin.id });
		expect(Math.hypot(goblin.x - 8.5, goblin.y - 14.5)).toBeLessThan(2.3);
		lab.until(() => goblin.intent === "guard");
		expect(goblin.health).toBeGreaterThanOrEqual(goblin.maxHealth * 0.95);
	});

	test("its monsters come out for whoever walks near it, farther than on their own", () => {
		let reaction = (plan: string[]) => {
			let lab = new Lab("defend");
			lab.draw(12, plan);
			lab.let("warrior");
			lab.until(() => lab.world.monsters[0]?.intent === "fight");
			return lab.world.adventurers[0]?.x ?? 0;
		};
		let room = ["       .....", "       .....", "       ....g"];
		let lair = ["       .N...", "       .....", "       ....g"];
		expect(reaction([CORRIDOR, ...lair])).toBeLessThan(reaction([CORRIDOR, ...room]));
	});
});

describe("weakness", () => {
	test("a skeleton suffers holy blows far more than another monster does", () => {
		expect(averageBlow("skeleton", "cleric")).toBeGreaterThan(
			averageBlow("goblin", "cleric") * 1.8,
		);
	});

	test("the troll is the slowest and hits hardest", () => {
		let { goblin, skeleton, troll } = SPECIES;
		expect(troll.run).toBeLessThan(Math.min(goblin.run, skeleton.run));
		expect(troll.damage).toBeGreaterThan(2 * Math.max(goblin.damage, skeleton.damage));
		expect(goblin.cost).toBeLessThan(skeleton.cost);
		expect(skeleton.cost).toBeLessThan(troll.cost);
	});

	test("a drained core halves their blows", () => {
		let harm = (starved: boolean) => {
			let lab = duel("troll", "warrior");
			lab.inside.starved = starved;
			lab.inside.world.ether = 0;
			return blowOf(lab);
		};
		expect(harm(true)).toBeLessThan(harm(false) * 0.7);
	});
});

/** The damage of the next blow a monster lands. */
function blowOf(lab: Lab): number {
	for (let tries = 0; tries < 200; tries++) {
		let struck = lab.next("struck", 60);
		if (struck.by?.startsWith("m")) return struck.damage;
	}
	throw new Error("The monster never landed a blow");
}

describe("growing and dying", () => {
	test("levels up by killing, and returns more éter for it", () => {
		let lab = duel("goblin", "mage");
		lab.doom();
		expect(lab.next("leveled")).toMatchObject({ figure: "m1", level: 2 });
		let [goblin] = lab.inside.world.monsters;
		expect(goblin?.maxHealth).toBeGreaterThan(SPECIES.goblin.health);
		if (goblin) goblin.health = 1;
		lab.let("warrior");
		let fell = lab.next("fell");
		expect(fell.monster.level).toBe(2);
		expect(fell.ether).toBe(6);
	});

	test("dies for good and returns half its cost", () => {
		let lab = duel("goblin", "warrior", "warrior", "mage");
		let before = lab.world.ether;
		let fell = lab.next("fell");
		expect(fell.ether).toBe(5);
		expect(lab.world.ether).toBeGreaterThanOrEqual(before + 5);
		expect(lab.world.monsters).toHaveLength(0);
		expect(lab.world.tally.lost).toBe(1);
	});
});

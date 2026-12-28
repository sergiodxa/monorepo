/**
 * Figures that stand together, played with the real rules: each one can be told from the next at a nest, on
 * a crowded post and in the middle of a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { CORRIDOR, Lab } from "~/app/test/simulation";

/** The distance between the centers of the two closest monsters. */
function closest(lab: Lab): number {
	let { monsters } = lab.world;
	let least = Number.POSITIVE_INFINITY;
	for (let [index, one] of monsters.entries()) {
		for (let other of monsters.slice(index + 1)) {
			least = Math.min(least, Math.hypot(one.x - other.x, one.y - other.y));
		}
	}
	return least;
}

/** The distance that lets a figure be told from the next. */
const APART = 0.49;

describe("figures that stand together", () => {
	test("monsters healing at the same side of a nest keep apart, and all heal", () => {
		let lab = new Lab("nest");
		lab.draw(12, [CORRIDOR, "       .", "       N"]);
		for (let x of [5, 6, 8]) lab.must({ do: "summon", species: "goblin", x, y: 12 });
		for (let goblin of lab.inside.world.monsters) goblin.health = 5;
		lab.play(5);
		expect(lab.world.monsters.map((one) => one.intent)).toEqual(["rest", "rest", "rest"]);
		expect(closest(lab)).toBeGreaterThan(APART);
		lab.play(6);
		expect(lab.world.monsters.every((one) => one.health > 20)).toBe(true);
	});

	test("monsters with the same post share the floor around it", () => {
		let lab = new Lab("post");
		lab.draw(12, [CORRIDOR, "     ....", "     ....", "     ...."]);
		lab.inside.world.ether = 500;
		for (let count = 0; count < 6; count++) {
			lab.until(() => lab.check({ do: "summon", species: "goblin", x: 6, y: 14 }) === null);
			lab.must({ do: "summon", species: "goblin", x: 6, y: 14 });
			lab.play(1);
			for (let goblin of lab.inside.world.monsters) goblin.stroll = 0;
			lab.play(2);
		}
		for (let goblin of lab.inside.world.monsters) goblin.stroll = 1_000_000;
		lab.play(5);
		expect(lab.world.monsters.every((one) => one.pose === "stand")).toBe(true);
		expect(closest(lab)).toBeGreaterThan(APART);
	});

	test("a troll and two goblins around the same adventurer keep apart and keep hitting", () => {
		let lab = new Lab("fight");
		lab.draw(12, [CORRIDOR, "     ....", "     ....", "     ....", "     ...."]);
		lab.must({ do: "summon", species: "troll", x: 7, y: 14 });
		lab.must({ do: "summon", species: "goblin", x: 7, y: 13 });
		lab.must({ do: "summon", species: "goblin", x: 8, y: 14 });
		lab.let("warrior");
		let everybody = [...lab.inside.world.monsters, ...lab.inside.world.adventurers];
		for (let one of everybody) one.maxHealth = one.health = 100_000;
		lab.until(() => lab.world.monsters.every((one) => one.intent === "fight"));
		lab.play(7);
		let near = 0;
		let hitters = new Set<string | null>();
		for (let moment = 0; moment < 60; moment++) {
			for (let event of lab.play(0.1)) if (event.type === "struck") hitters.add(event.by);
			if (closest(lab) < APART) near += 1;
		}
		expect(near).toBe(0);
		expect(hitters.size).toBe(4);
	});

	test("groups at a chest in a dead end leave its only side to those who take from it", () => {
		let lab = new Lab("chest");
		lab.draw(12, [CORRIDOR, "     .", "     .", "     .", "     C"]);
		let { world } = lab.inside;
		for (let count = 0; count < 3; count++) lab.let("warrior", "thief");
		for (let band of world.groups) band.since = -1000;
		for (let one of world.adventurers) Object.assign(one, { x: 5.5, y: 15.5, toX: 5.5, toY: 15.5 });
		lab.play(2.4);
		let beside = world.adventurers.filter((one) => Math.floor(one.y) === 15);
		expect(world.adventurers.filter((one) => one.intent === "steal")).toHaveLength(3);
		expect(beside.length).toBeLessThan(6);
		let gaps = world.adventurers.flatMap((one, index) =>
			world.adventurers
				.slice(index + 1)
				.map((other) => Math.hypot(one.x - other.x, one.y - other.y)),
		);
		expect(Math.min(...gaps)).toBeGreaterThan(0.3);
	});
});

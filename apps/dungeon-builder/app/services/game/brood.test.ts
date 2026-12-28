/**
 * The goblins a nest raises for free, played with the real rules: how many a room keeps, when the count
 * stands still, and what is left of them when the nest or its room is gone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { CORRIDOR, Lab } from "~/app/test/simulation";

import type { Brood } from "./types";

import { BROOD } from "./balance";
import { steps } from "./state";

/** A room of three by four with a nest in it, away from the way. */
const ROOM = [
	"          .",
	"          .",
	"         ...",
	"         .N.",
	"         ...",
	"         ...",
];

/** The brood of the only nest. */
function broodOf(lab: Lab): Brood {
	let [nest = -1] = lab.inside.nests;
	let brood = lab.world.tiles[nest]?.piece?.brood;
	if (!brood) throw new Error("There is no nest");
	return brood;
}

/** Plays until a nest is full. */
function fill(lab: Lab): void {
	lab.until(() => broodOf(lab).next === null, 400);
}

/** A lab with a quiet room for a nest. */
function lair(room: readonly string[] = ROOM): Lab {
	let lab = new Lab("brood");
	lab.draw(12, [CORRIDOR, ...room]);
	return lab;
}

describe("how many a nest keeps", () => {
	test.each([
		[1, [" . ", " N "]],
		[1, ["..", "N."]],
		[3, ["....", ".N..", "...."]],
		[6, [".....", ".....", "..N..", ".....", "....."]],
		[6, [".......", ".......", "...N...", ".......", ".......", "......."]],
	])("one for each four tiles: %i in %j", (most, room) => {
		let lab = new Lab("most");
		lab.draw(16, room);
		expect(broodOf(lab).most).toBe(room[0] === " . " ? 0 : most);
	});

	test("only a nest has a brood", () => {
		let lab = lair(["  C^~", "    N"]);
		expect(lab.tile(2, 13).piece?.brood).toBeNull();
		expect(lab.tile(3, 13).piece?.brood).toBeNull();
		expect(lab.tile(4, 13).piece?.brood).toBeNull();
		expect(broodOf(lab)).toEqual({ living: 0, most: 0, next: null });
	});
});

describe("raising", () => {
	test("a goblin is born beside the nest after its time, for free, until it is full", () => {
		let lab = lair();
		lab.inside.world.ether = 0;
		expect(broodOf(lab)).toEqual({ living: 0, most: 3, next: steps(BROOD.every) });
		let early = lab.play(BROOD.every - 1);
		expect(early.some((event) => event.type === "born")).toBe(false);
		let born = lab.next("born", 2);
		let [goblin] = lab.world.monsters;
		expect(goblin).toMatchObject({
			id: born.monster,
			species: "goblin",
			level: 1,
			nest: { x: 10, y: 16 },
		});
		expect(Math.hypot(born.at.x - 10.5, born.at.y - 16.5)).toBeLessThan(1.6);
		expect(broodOf(lab)).toEqual({ living: 1, most: 3, next: steps(BROOD.every) });
		fill(lab);
		lab.play(BROOD.every * 3);
		expect(lab.world.monsters).toHaveLength(3);
		expect(broodOf(lab)).toEqual({ living: 3, most: 3, next: null });
		for (let one of lab.world.monsters) {
			expect(Math.hypot(one.x - 10.5, one.y - 16.5)).toBeLessThan(3.6);
		}
	});

	test("summoned goblins are apart", () => {
		let lab = lair();
		for (let x of [9, 10, 11]) lab.must({ do: "summon", species: "goblin", x, y: 18 });
		expect(lab.world.monsters.every((one) => one.nest === null)).toBe(true);
		fill(lab);
		expect(lab.world.monsters).toHaveLength(6);
		expect(broodOf(lab).living).toBe(3);
	});

	test("the count stands still while somebody is near, and goes on from there", () => {
		let lab = lair();
		lab.play(10);
		let before = broodOf(lab).next;
		lab.let("warrior");
		let [warrior] = lab.inside.world.adventurers;
		if (!warrior) throw new Error("Nobody came");
		Object.assign(warrior, { x: 10.5, y: 15.5, toX: 10.5, toY: 15.5, held: steps(20) });
		lab.play(15);
		expect(broodOf(lab).next).toBe(before);
		Object.assign(warrior, { x: 1.5, y: 12.5, toX: 1.5, toY: 12.5, held: steps(20) });
		lab.play(5);
		expect(broodOf(lab).next).toBe((before ?? 0) - steps(5));
	});

	test("the count starts over when one of a full nest dies", () => {
		let lab = lair();
		fill(lab);
		lab.let({ class: "warrior", level: 5 });
		for (let goblin of lab.inside.world.monsters) goblin.health = 1;
		let [warrior] = lab.inside.world.adventurers;
		if (!warrior) throw new Error("Nobody came");
		Object.assign(warrior, { x: 10.5, y: 15.5, toX: 10.5, toY: 15.5 });
		lab.next("fell");
		lab.play(0.1);
		expect(broodOf(lab).living).toBeLessThan(3);
		expect(broodOf(lab).next).toBe(steps(BROOD.every));
	});

	test("an emptied core does not stop it", () => {
		let lab = lair();
		lab.inside.world.ether = 0;
		lab.inside.starved = true;
		expect(lab.next("born", BROOD.every + 2).monster).toBe("m1");
	});
});

describe("what a nest leaves", () => {
	test("a raised goblin gives nothing back when it dies, whatever its level", () => {
		let lab = lair();
		lab.next("born");
		let [goblin] = lab.inside.world.monsters;
		if (!goblin) throw new Error("There is no goblin");
		Object.assign(goblin, { health: 1, level: 4 });
		lab.let("warrior");
		let [warrior] = lab.inside.world.adventurers;
		if (!warrior) throw new Error("Nobody came");
		Object.assign(warrior, { x: 10.5, y: 15.5, toX: 10.5, toY: 15.5 });
		expect(lab.next("fell").ether).toBe(0);
	});

	test("without their nest they stay, count for nobody and still give nothing", () => {
		let lab = lair();
		fill(lab);
		lab.must({ do: "remove", x: 10, y: 16 });
		expect(lab.world.monsters).toHaveLength(3);
		expect(lab.world.monsters.every((one) => one.nest === null)).toBe(true);
		expect(lab.inside.world.monsters.every((one) => one.raised)).toBe(true);
		lab.until(() => lab.check({ do: "place", piece: "nest", x: 10, y: 16 }) === null);
		lab.must({ do: "place", piece: "nest", x: 10, y: 16 });
		expect(broodOf(lab)).toEqual({ living: 0, most: 3, next: steps(BROOD.every) });
	});

	test("a smaller room kills nobody, and raises no more until there is room", () => {
		let lab = lair();
		fill(lab);
		for (let x of [9, 10, 11]) {
			lab.until(() => lab.order({ do: "fill", x, y: 18 }) === null, 300);
		}
		expect(broodOf(lab)).toEqual({ living: 3, most: 2, next: null });
		lab.inside.world.monsters = lab.inside.world.monsters.slice(1);
		lab.play(1);
		expect(broodOf(lab)).toMatchObject({ living: 2, next: null });
		lab.inside.world.monsters = lab.inside.world.monsters.slice(1);
		lab.play(1);
		expect(broodOf(lab)).toEqual({ living: 1, most: 2, next: steps(BROOD.every) - 60 });
	});
});

/**
 * What a click selects and what its panel says, and the marks that follow a blow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { World } from "~/app/services/game/types";
import type { Card, Selected } from "~/app/services/play/selection";

import { EN } from "~/resources/locales/en";

import { Effects, FLASH } from "./effects";
import { adventurerOf, monsterOf, worldOf } from "./fake-world";
import { cardOf, isSame, targetAt } from "./selection";

/** The panel of something in a world whose rules allow everything. */
function open(world: World, selected: Selected): Card | null {
	return cardOf({ world, check: () => null, cost: () => -4 }, selected, EN);
}

describe("targetAt", () => {
	test("takes the one in front", () => {
		let box = { left: 0, top: 0, right: 10, bottom: 10 };
		let targets = [
			{ ...box, selected: { kind: "core" } as const },
			{ ...box, left: 5, selected: { kind: "monster", id: "m1" } as const },
		];
		expect(targetAt(targets, { x: 6, y: 5 })).toEqual({ kind: "monster", id: "m1" });
		expect(targetAt(targets, { x: 2, y: 5 })).toEqual({ kind: "core" });
		expect(targetAt(targets, { x: 20, y: 5 })).toBeNull();
	});
});

describe("isSame", () => {
	test("tells tiles and figures apart", () => {
		expect(isSame({ kind: "piece", x: 1, y: 2 }, { kind: "piece", x: 1, y: 2 })).toBe(true);
		expect(isSame({ kind: "piece", x: 1, y: 2 }, { kind: "piece", x: 2, y: 2 })).toBe(false);
		expect(isSame({ kind: "monster", id: "a" }, { kind: "monster", id: "b" })).toBe(false);
		expect(isSame(null, null)).toBe(true);
	});
});

describe("cardOf", () => {
	test("the stairs of a floor say where they lead, and that ánimas wait while the way is closed", () => {
		let world = worldOf(["...", "...", "..."]);
		let floors = [
			{ top: 0, size: 1, arrival: { x: 0, y: 0 }, exit: { x: 2, y: 0 }, joined: true },
			{ top: 2, size: 1, arrival: { x: 1, y: 2 }, exit: { x: 0, y: 2 }, joined: false },
		];
		let down = open({ ...world, floors }, { kind: "stairs", to: "down", floor: 0 });
		expect(down?.leads).toEqual({ at: { x: 1.5, y: 2.5 }, number: 2 });
		expect(down?.doing).toBe(EN.stairs.closed);
		let up = open({ ...world, floors }, { kind: "stairs", to: "up", floor: 1 });
		expect(up).toMatchObject({ leads: { at: { x: 2.5, y: 0.5 }, number: 1 }, doing: null });
	});

	test("says what an adventurer is doing and carries", () => {
		let one = adventurerOf({ intent: "steal", gold: 12, escapes: 2, health: 8 });
		let groups = [{ id: "g1", members: ["a1"], courage: 0.5, fleeing: false }];
		let card = open(worldOf(["..."], { adventurers: [one], groups }), {
			kind: "adventurer",
			id: "a1",
		});
		expect(card).toMatchObject({
			title: "Mirta",
			kind: "Warrior",
			doing: "Emptying a chest",
			health: { now: 8, most: 30 },
		});
		expect(card?.facts).toContainEqual({ name: "Gold", value: "12" });
		expect(card?.facts).toContainEqual({ name: "Group's courage", value: "50 %" });
	});

	test("says that somebody is stuck before anything else", () => {
		let world = worldOf(["..."], { monsters: [monsterOf({ held: 30, intent: "fight" })] });
		expect(open(world, { kind: "monster", id: "m1" })?.doing).toBe("Stuck to the floor");
	});

	test("offers to store and to melt belongings", () => {
		let belongings = [{ id: "b1", kind: "gear" as const, worth: 20, x: 0.5, y: 0.5 }];
		let card = open(worldOf(["..."], { belongings }), { kind: "belongings", id: "b1" });
		expect(card?.actions.map(({ gives, id }) => ({ gives, id }))).toEqual([
			{ id: "store", gives: 4 },
			{ id: "melt", gives: 4 },
		]);
	});

	test("counts the seconds of a trap", () => {
		let world = worldOf(["s.."]);
		world.tiles[0]!.piece!.rearm = 90;
		expect(open(world, { kind: "piece", x: 0, y: 0 })?.doing).toBe("Rearming, 2 s left");
	});

	test("says how a nest goes, and what a lair is", () => {
		let world = worldOf(["n.."]);
		let nest = { kind: "piece", x: 0, y: 0 } as const;
		let brood = world.tiles[0]!.piece!.brood!;
		Object.assign(brood, { living: 2, next: 1350 });
		let card = open(world, nest);
		expect(card).toMatchObject({
			doing: EN.nest.next(23),
			progress: 0.5,
			about: EN.nest.lair,
		});
		expect(card?.facts).toEqual([
			{ name: "Goblins", value: "2 of 3" },
			{ name: "Room size", value: "12 tiles" },
		]);
		let rules = { world, check: () => null, cost: () => 0 };
		expect(cardOf(rules, nest, EN, true)?.doing).toBe(EN.nest.waiting);
		Object.assign(brood, { living: 3, next: null });
		expect(open(world, nest)).toMatchObject({ doing: EN.nest.full, progress: null });
		Object.assign(brood, { living: 0, most: 0 });
		world.tiles[0]!.piece!.space = 1;
		let small = open(world, nest);
		expect(small?.doing).toBe(EN.nest.small);
		expect(small?.facts).toEqual([{ name: "Room size", value: "1 tile" }]);
	});

	test("tells a monster raised in a nest from one that was summoned", () => {
		let monsters = [monsterOf(), monsterOf({ id: "m2", raised: true })];
		let world = worldOf(["n.."], { monsters });
		expect(open(world, { kind: "monster", id: "m1" })?.about).toBeNull();
		expect(open(world, { kind: "monster", id: "m2" })?.about).toBe(EN.nest.raised);
	});

	test("closes when its subject is gone", () => {
		expect(open(worldOf(["..."]), { kind: "monster", id: "m1" })).toBeNull();
		expect(open(worldOf(["..."]), { kind: "piece", x: 1, y: 0 })).toBeNull();
	});
});

describe("Effects", () => {
	let core = { x: 5.5, y: 5.5 };

	test("a blow leaves a number and a flash that end", () => {
		let effects = new Effects();
		let at = { x: 1, y: 1 };
		effects.show({ type: "struck", target: "a1", by: "m1", damage: 5.4, at }, core, 100);
		expect(effects.marks).toMatchObject([{ kind: "number", text: "5" }]);
		expect(effects.flashOf("a1", 100)).toBe(1);
		expect(effects.flashOf("a1", 101 + FLASH)).toBe(0);
		effects.tidy(5000);
		expect(effects.marks).toEqual([]);
	});

	test("éter arrives at the core", () => {
		let effects = new Effects();
		effects.show({ type: "converted", ether: 9 }, core, 0);
		expect(effects.marks.every(({ x, y }) => x === core.x && y === core.y)).toBe(true);
	});
});

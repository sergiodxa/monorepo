/**
 * The objects made for one branch of magic: nowhere in the world until a branch names them, and what each
 * does for that branch and for the rest once one does. A branch of today names each of them for the test.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { BranchObject, FocusKind } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { createAlly, powerOfAlly, wholeOfAlly } from "../allies/state";
import { NO_CONTROLS } from "../engine";
import { plainFocus } from "../gear";
import { makeEquipment, rollShape } from "../loot";
import { BRANCH_OBJECTS } from "../types";

import type { Branch } from "./branch";
import type { SpellElement, SpellId } from "./spells";

import { BRANCHES } from "./branches/index";
import { SANCTUARY } from "./branches/light/balance";
import { namesInUse, objectsInUse } from "./objects";
import { SPELLBOOK } from "./spells";

/** Has a branch of today name an object. */
function name(element: SpellElement, object: BranchObject): void {
	Object.assign(BRANCHES[element], { object });
}

/** What each branch names in the game, which these tests take away and give back. */
const NAMED = Object.values<Branch>(BRANCHES).map((branch) => ({ branch, object: branch.object }));

beforeEach(() => {
	for (let { branch } of NAMED) delete branch.object;
});

afterEach(() => {
	for (let { branch, object } of NAMED) {
		if (object === undefined) delete branch.object;
		else branch.object = object;
	}
});

/** A fight with an object in the hand and a spell in the first slot. */
function holding(object: FocusKind | null, spell: SpellId): Game {
	let game = createFight(["skeleton"], { awake: true });
	game.progress.gear.right = null;
	game.progress.gear.left = object === null ? null : plainFocus("held", "steel", object);
	game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
	game.magic.rest({ ...game.magicStats, mana: 400 });
	Object.assign(game.hero, { x: 160, y: 165, facing: "up" });
	Object.assign(firstFoe(game), { x: 160, y: 60 });
	return game;
}

/** Casts the first spell and answers what it put in the room. */
function cast(game: Game) {
	run(game, SPELLBOOK[game.progress.magic.slots[0]!.spell].numbers.chant + 0.05, {
		controls: { spells: [true] },
	});
	game.step(NO_CONTROLS);
	let { bolts, zones } = game.magic.field;
	return [...bolts, ...zones][0]!;
}

/** Every object that turns up in many rolls of luck. */
function found(): Set<FocusKind> {
	let random = createRandom(7);
	let types = { weapon: 0, shield: 0, armor: 0, accessory: 0, focus: 1 };
	let shapes = Array.from({ length: 200 }, () => rollShape(random, types));
	return new Set(shapes.flatMap((shape) => (shape.type === "focus" ? [shape.focus] : [])));
}

describe("the objects of the game", () => {
	test("are the three every branch uses, and one for each branch of nature, runes and illusion", () => {
		for (let { branch, object } of NAMED) if (object !== undefined) branch.object = object;
		expect(objectsInUse()).toEqual(["book", "orb", "skull", ...BRANCH_OBJECTS]);
		expect(found()).toEqual(new Set(objectsInUse()));
	});
});

describe("an object no branch names", () => {
	test("is not found, sold or made, and one that a branch names is", () => {
		expect(objectsInUse()).toEqual(["book", "orb", "skull"]);
		expect(found()).toEqual(new Set(["book", "orb", "skull"]));
		name("wind", "horn");
		expect(objectsInUse()).toEqual(["book", "orb", "skull", "horn"]);
		expect(found()).toEqual(new Set(["book", "orb", "skull", "horn"]));
	});

	test("keeps its pieces with a name out of what luck finds until a branch names it", () => {
		let pieces = ["gjallarhorn", "amalthea", "olifant"] as const;
		let named = (shape: FocusKind) => {
			let making = { level: 80, luck: 1e6, shape: { type: "focus", focus: shape } } as const;
			let made = Array.from({ length: 60 }, (_, seed) => {
				return makeEquipment(createRandom(seed), `found-${seed}`, making).unique;
			});
			return new Set(made.filter((unique) => unique !== null));
		};
		expect(namesInUse().filter((name) => pieces.some((one) => one === name))).toEqual([]);
		expect(named("horn").size).toBe(0);
		expect(named("skull").size).toBeGreaterThan(0);
		name("wind", "horn");
		expect(namesInUse()).toEqual(expect.arrayContaining([...pieces]));
		expect(namesInUse()).not.toContain("rok");
		expect(pieces).toEqual(expect.arrayContaining([...named("horn")]));
		expect(named("horn").size).toBeGreaterThan(0);
	});

	test("gives every spell a little power and nothing else", () => {
		for (let object of BRANCH_OBJECTS) {
			let { darkness, power } = holding(object, "gust").magicStats;
			let bare = holding(null, "gust").magicStats;
			expect(power).toBeGreaterThan(bare.power);
			expect(power).toBeLessThan(holding("book", "gust").magicStats.power);
			expect(darkness).toBe(1);
		}
	});
});

describe("the object of a branch", () => {
	test("makes the spells of its branch stronger, and leaves the others with its little power", () => {
		name("wind", "runestone");
		let gust = cast(holding("runestone", "gust"));
		let shard = cast(holding("runestone", "shard"));
		expect(gust.cast.power / cast(holding("orb", "gust")).cast.power).toBeCloseTo(1 + 0.35 * 0.6);
		expect(shard.cast.power).toBeCloseTo(cast(holding("orb", "shard")).cast.power);
		expect([gust.cast.waits, shard.cast.waits]).toEqual([1, undefined]);
	});

	test("the mask makes what they leave last longer", () => {
		name("light", "mask");
		expect(cast(holding("orb", "sanctuary"))).toMatchObject({ length: SANCTUARY.time });
		let zone = cast(holding("mask", "sanctuary"));
		expect(zone).toMatchObject({ kind: "sanctuary" });
		expect("length" in zone && zone.length).toBeCloseTo(SANCTUARY.time * (1 + 0.35 * 0.6));
	});

	test("the horn is for the allies of its branch, and the skull for all the others", () => {
		name("earth", "horn");
		let life = (object: FocusKind, kind: "golem" | "warrior") =>
			wholeOfAlly(holding(object, "gust"), createAlly(kind, { x: 0, y: 0 }));
		expect(life("horn", "golem")).toBeCloseTo(life("orb", "golem") * 1.35);
		expect(life("skull", "golem")).toBeCloseTo(life("orb", "golem"));
		expect(life("skull", "warrior")).toBeCloseTo(life("orb", "warrior") * 1.35);
		expect(life("horn", "warrior")).toBeCloseTo(life("orb", "warrior"));
		let golem = createAlly("golem", { x: 160, y: 120 }, { level: 1 });
		let power = (object: FocusKind) => powerOfAlly(holding(object, "gust"), golem);
		expect(power("horn")).toBeCloseTo(power("orb") * 1.35);
	});
});

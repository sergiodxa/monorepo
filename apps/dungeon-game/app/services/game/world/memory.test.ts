/**
 * What a playthrough remembers of the dungeon and how it ends: the cities, the blessing of the road,
 * the bosses, the only life of a hardcore character and the grave it leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import { describe, expect, test } from "vitest";

import type { Equipment } from "../types";

import { GODS } from "../types";

import type { Remains } from "./cemetery";
import type { WorldProgress, WorldRoom } from "./types";

import { canOpen, emptyCemetery, endRun, openGrave, readCemetery } from "./cemetery";
import { createFloor } from "./dungeon";
import {
	comeHome,
	destinationsFrom,
	favorOf,
	hasCarrier,
	isFirstDefeat,
	newWorld,
	noteBoss,
	oldWorld,
	receiveBlessing,
	visitCity,
} from "./memory";
import { worldSchema } from "./save";

/** Accepts any object as an item; the rest of the save has the real schema. */
const ITEM = s.object({ id: s.string() }, { unknownKeys: "passthrough" }) as unknown as s.Schema<
	unknown,
	Equipment
>;

const SWORD: Equipment = {
	type: "weapon",
	id: "made-1",
	weapon: "long-sword",
	material: "steel",
	rarity: "rare",
	level: 9,
	properties: [],
	unique: null,
	condition: 0.7,
};

const REMAINS: Remains = {
	seed: 42,
	floor: 9,
	room: 3,
	x: 120,
	y: 120,
	god: "tyr",
	day: 6,
	item: SWORD,
};

/** Reads a memory the way a save does. */
async function read(value: unknown): Promise<WorldProgress> {
	let result = await validate({ world: value }, s.object({ world: worldSchema(ITEM) }));
	if (isFailure(result)) throw result.error;
	return result.data.world;
}

describe("the save", () => {
	test("one without a memory of the dungeon reads as an old playthrough", async () => {
		expect(await read(undefined)).toEqual(oldWorld());
	});

	test("the number of gods a playthrough began with stays, whatever the game has now", async () => {
		let begun = newWorld({ seed: 42, run: "b" });

		expect(begun.gods).toBe(GODS.length);
		for (let gods of [3, 9]) expect(await read({ ...begun, gods })).toMatchObject({ gods });
	});

	test("a full memory comes back the same", async () => {
		let world = newWorld({ seed: 42, run: "b", hardcore: true });
		world = noteBoss(receiveBlessing(visitCity(world, 15), "neith"), 14, 3);
		world.grave = { ...REMAINS, run: "a" };

		expect(await read(JSON.parse(JSON.stringify(world)))).toEqual(world);
	});
});

describe("travel", () => {
	test("the transport goes only down, and only to cities visited", () => {
		let world = visitCity(visitCity(visitCity(oldWorld(), 30), 15), 30);

		expect(world.cities).toEqual([15, 30]);
		expect(destinationsFrom(world, 0)).toEqual([15, 30]);
		expect(destinationsFrom(world, 15)).toEqual([30]);
		expect(destinationsFrom(world, 35)).toEqual([]);
	});

	test("trips are sold in safe zones and cities", () => {
		let world = newWorld({ seed: 1, run: "a" });
		let sold = [1, 3, 5, 10, 15].map((floor) => hasCarrier(createFloor(1, { floor, world })[0]!));

		expect(sold).toEqual([false, false, true, true, true]);
	});
});

describe("the blessing of a city", () => {
	test("it helps a little from another god, more from their own, and ends at home", () => {
		let world = oldWorld();
		let other = receiveBlessing(world, "neith");
		let own = receiveBlessing(world, "tyr");

		expect(favorOf(world, "tyr", "tyr")).toBe(1);
		expect(favorOf(world, "tyr", "neith")).toBe(0);
		expect(favorOf(other, "tyr", "neith")).toBe(0.5);
		expect(favorOf(other, "tyr", "tyr")).toBe(1);
		expect(favorOf(own, "tyr", "tyr")).toBe(1.5);
		expect(favorOf(comeHome(own), "tyr", "tyr")).toBe(1);
	});
});

describe("bosses", () => {
	test("only the first defeat of each is the first", () => {
		let world = noteBoss(oldWorld(), 14, 3);

		expect(isFirstDefeat(oldWorld(), 14)).toBe(true);
		expect(isFirstDefeat(world, 14)).toBe(false);
		expect(isFirstDefeat(world, 29)).toBe(true);
		expect(noteBoss(world, 14, 12).bosses).toEqual([{ floor: 14, day: 12 }]);
	});
});

describe("a hardcore death", () => {
	let alive = newWorld({ seed: 42, run: "only", hardcore: true });

	test("the playthrough never opens again, not even from a copy made before", () => {
		let copy = structuredClone(alive);
		let { cemetery, world } = endRun(alive, emptyCemetery(), REMAINS);

		expect(canOpen(alive, emptyCemetery())).toBe(true);
		expect(canOpen(world, emptyCemetery())).toBe(false);
		expect(canOpen(copy, cemetery)).toBe(false);
	});

	test("it stays shut after another grave takes its place on the seed", () => {
		let first = endRun(alive, emptyCemetery(), REMAINS).cemetery;
		let next = newWorld({ seed: 42, run: "second", hardcore: true });
		let { cemetery } = endRun(next, first, { ...REMAINS, floor: 2 });

		expect(cemetery.graves).toMatchObject([{ run: "second", floor: 2 }]);
		expect(canOpen(alive, cemetery)).toBe(false);
		expect(canOpen(next, cemetery)).toBe(false);
	});

	test("a normal playthrough goes on, with nobody buried", () => {
		let normal = newWorld({ seed: 42, run: "normal" });
		let { cemetery, world } = endRun(normal, emptyCemetery(), REMAINS);

		expect(world).toBe(normal);
		expect(cemetery).toEqual(emptyCemetery());
		expect(canOpen(world, cemetery)).toBe(true);
	});

	test("the next character on that seed finds the grave, and takes its item once", () => {
		let { cemetery } = endRun(alive, emptyCemetery(), REMAINS);
		let world = newWorld({ seed: 42, run: "later", cemetery });
		let graveIn = (from: WorldProgress) =>
			(createFloor(42, { floor: 9, world: from }) as WorldRoom[])[3]!.world.fixtures.find(
				({ kind }) => kind === "grave",
			);
		let opened = openGrave(world);

		expect(graveIn(world)).toMatchObject({ x: 120, y: 120, used: false });
		expect(opened.item).toEqual(SWORD);
		expect(graveIn(opened.world)).toMatchObject({ used: true });
		expect(openGrave(opened.world).item).toBeNull();
		expect(newWorld({ seed: 43, run: "elsewhere", cemetery }).grave).toBeNull();
	});

	test("the cemetery comes back from the browser, and starts empty", async () => {
		let { cemetery } = endRun(alive, emptyCemetery(), REMAINS);
		let kept = await readCemetery(JSON.stringify(cemetery), ITEM);
		let none = await readCemetery(null, ITEM);
		let broken = await readCemetery("{", ITEM);

		expect(isSuccess(kept) && kept.data).toEqual(cemetery);
		expect(isSuccess(none) && none.data).toEqual(emptyCemetery());
		expect(isFailure(broken)).toBe(true);
	});
});

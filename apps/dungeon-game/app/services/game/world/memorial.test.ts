/**
 * What the memorial keeps of each hardcore death: everything known when it happens, one entry for each
 * playthrough, the graves from before it, and whatever can still be read of older or damaged data.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { growthAt, readyProgress, startGame } from "../../../test/game";
import { WOUNDS } from "../balance";
import { trapBlow } from "../last-blow";
import { DEFAULT_LOOK, PLAIN } from "../look";

import type { Departed } from "./memorial";
import type { Grave } from "./types";

import { departedFrom, engrave, readMemorial } from "./memorial";
import { newWorld } from "./memory";

/** Somebody with everything known, by their playthrough. */
function somebody(run: string, change: Partial<Departed> = {}): Departed {
	let world = newWorld({ seed: 3, run, hardcore: true });
	let game = startGame(3, { ...readyProgress({ world }), growth: growthAt(9), god: "tyr" });
	game.progress.deepest = 14;
	game.progress.day = 21;
	game.travelTo(12);
	game.progress.gear.body = null;
	game.hero.wounds = WOUNDS - 1;
	game.strikeHero({ power: 1000, direction: { x: 0, y: 1 }, by: trapBlow("spikes") });
	expect(game.hero.action.kind).toBe("fallen");
	return { ...departedFrom(game, DEFAULT_LOOK), ...change };
}

/** A grave as the cemetery keeps it. */
function graveOf(run: string, seed: number): Grave {
	return { run, seed, floor: 4, room: 1, x: 10, y: 20, god: "neith", day: 6, item: null };
}

/** The runs on a stored memorial, as the player reads them. */
async function runsOn(stored: string | null, graves: Grave[] = []): Promise<string[]> {
	return (await readMemorial(stored, graves)).map(({ run }) => run);
}

describe("an entry", () => {
	test("knows the whole life that ended", () => {
		expect(somebody("a")).toMatchObject({
			run: "a",
			seed: 3,
			floor: 12,
			day: 21,
			god: "tyr",
			deepest: 14,
			level: 9,
			look: DEFAULT_LOOK,
			gear: { body: null, right: { type: "weapon" } },
			blow: { by: "trap", trap: "spikes" },
		});
	});

	test("comes back as it was written", async () => {
		let departed = somebody("a");
		expect(await readMemorial(engrave(null, departed, []), [])).toEqual([departed]);
	});

	test("from before faces could be chosen comes back with the face they had", async () => {
		let look = {
			hair: "long",
			hairColor: "red",
			skin: "dark",
			eyes: "green",
			cloth: "red",
			paint: null,
		};
		let stored = JSON.stringify({ entries: [{ ...somebody("a"), look }] });

		expect((await readMemorial(stored, []))[0]?.look).toEqual({ ...look, ...PLAIN });
	});

	test("is written once for each playthrough, two of them on one seed included", async () => {
		let stored = engrave(null, somebody("a"), []);
		stored = engrave(stored, somebody("b"), []);
		stored = engrave(stored, somebody("a"), []);
		expect(await runsOn(stored)).toEqual(["b", "a"]);
	});
});

describe("the graves from before the memorial", () => {
	test("are read at the end with only what they know", async () => {
		let stored = engrave(null, somebody("new"), []);
		let [, old] = await readMemorial(stored, [graveOf("old", 8)]);
		expect(old).toEqual({
			run: "old",
			seed: 8,
			floor: 4,
			day: 6,
			god: "neith",
			deepest: null,
			level: null,
			look: null,
			gear: null,
			blow: null,
		});
		expect(await runsOn(null, [graveOf("first", 1), graveOf("last", 2)])).toEqual([
			"last",
			"first",
		]);
	});

	test("stay once another death takes their place in the cemetery", async () => {
		let stored = engrave(null, somebody("new"), [graveOf("old", 3), graveOf("other", 4)]);
		expect(await runsOn(stored, [graveOf("new", 3), graveOf("other", 4)])).toEqual([
			"new",
			"other",
			"old",
		]);
	});
});

describe("stored data", () => {
	test.each([null, "", "{broken", "null", "[]", '{"entries":4}'])(
		"%j is nobody",
		async (stored) => {
			expect(await runsOn(stored)).toEqual([]);
		},
	);

	test("without the newer fields still names who fell", async () => {
		let { day, floor, god, run, seed } = somebody("a");
		let core = { day, floor, god, run, seed };
		let [read] = await readMemorial(JSON.stringify({ entries: [core] }), []);
		expect(read).toEqual({
			...core,
			blow: null,
			deepest: null,
			gear: null,
			level: null,
			look: null,
		});
	});

	test("with a part nobody understands loses only that part", async () => {
		let entry = {
			...somebody("a"),
			god: "nobody",
			look: { hair: "gone" },
			blow: { by: "foe", species: "unknown" },
		};
		let [read] = await readMemorial(JSON.stringify({ entries: [entry] }), []);
		expect(read).toMatchObject({ run: "a", god: null, look: null, blow: null, level: 9 });
		expect(read?.gear).toEqual(entry.gear);
	});

	test("keeps an entry it cannot read when another one is written", async () => {
		let stored = JSON.stringify({ entries: [{ run: "future", shape: 2 }, 7] });
		expect(await runsOn(stored)).toEqual([]);
		let next = engrave(stored, somebody("a"), []);
		expect(JSON.parse(next)).toMatchObject({
			entries: [{ run: "future", shape: 2 }, 7, { run: "a" }],
		});
		expect(await runsOn(next)).toEqual(["a"]);
	});
});

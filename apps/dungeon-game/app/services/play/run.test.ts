/**
 * How a new playthrough is chosen: the dungeon by its number, one life or the rescue, and what the
 * graveyard keeps of a life that ended.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

import type { Game } from "~/app/services/game/engine";
import type { Gear } from "~/app/services/game/types";
import type { WorldProgress } from "~/app/services/game/world/types";

import { DEFAULT_LOOK } from "~/app/services/game/look";
import { emptyCemetery, endRun } from "~/app/services/game/world/cemetery";
import { newWorld } from "~/app/services/game/world/memory";
import { growthAt } from "~/app/test/game";

import type { Play } from "./play";

import { isAlive, keepGraveyard, keepsakeOf, remainsOf, visitGraveyard } from "./graveyard";
import { visitMemorial } from "./memorial";
import { pickRun, readNumber, Run } from "./run";
import { eraseSlot, takenSlots } from "./slots";

/** A browser that remembers while the test lasts. */
function memory(): Pick<Storage, "getItem" | "setItem" | "removeItem"> {
	let kept = new Map<string, string>();
	return {
		getItem: (key) => kept.get(key) ?? null,
		setItem: (key, value) => void kept.set(key, value),
		removeItem: (key) => void kept.delete(key),
	};
}

beforeEach(() => {
	vi.stubGlobal("localStorage", memory());
});

/** A piece worn, as rare as asked. */
function piece(id: string, rarity: string) {
	return {
		type: "shield",
		id,
		material: "iron",
		rarity,
		level: 3,
		properties: [],
		unique: null,
		condition: 1,
	};
}

/** What a character wears, with only the pieces given. */
function gearWith(pieces: Partial<Record<keyof Gear, unknown>>): Gear {
	let bare = { right: null, left: null, head: null, body: null, feet: null, accessory: null };
	return { ...bare, ...pieces } as Gear;
}

/** A page whose character fell on floor 9. */
function pageOf(world: WorldProgress) {
	let room = {};
	let engine = {
		seed: 77,
		floor: 9,
		room,
		rooms: [{}, {}, room],
		hero: { x: 120, y: 90, action: { kind: "fallen", time: 0 } },
		lastBlow: { by: "trap", trap: "arrows" },
		progress: {
			world,
			day: 12,
			god: "tyr",
			deepest: 11,
			growth: growthAt(7),
			gear: gearWith({ left: piece("made-1", "rare") }),
		},
	} as unknown as Game;
	let erase = vi.fn();
	let play = { engine, playthrough: { erase, hasSave: true, look: DEFAULT_LOOK }, update: vi.fn() };
	return { engine, erase, play: play as unknown as Play };
}

describe("the number of a dungeon", () => {
	test.each([
		["123", 123],
		[" 4 294 967 295 ", 4_294_967_295],
		["4294967296", null],
		["", null],
		["abc", null],
	])("%j is read as %j", (text, number) => {
		expect(readNumber(text)).toBe(number);
	});

	test("writing it chooses that dungeon and drops what is not a digit", () => {
		let before = { isHardcore: false, dungeon: "any", number: "", skips: false } as const;

		expect(pickRun(before, "number", "12a3")).toMatchObject({ dungeon: "number", number: "123" });
		expect(pickRun(before, "life", "one").isHardcore).toBe(true);
		expect(pickRun(before, "hair", "long")).toBe(before);
	});
});

describe("a new playthrough", () => {
	let world = newWorld({ seed: 77, run: "before" });

	test("starts with the rescue in a dungeon with a short number", async () => {
		let run = new Run(pageOf(world).play);
		run.choose();
		let start = await run.create();

		expect(start.seed).toBeLessThan(1_000_000);
		expect(start.world).toMatchObject({ hardcore: false, over: false, charted: 0, grave: null });
		expect(start.world.run).not.toBe("");
	});

	test("draws again when a seed would make the first dungeons more likely", async () => {
		let seeds = [2 ** 32 - 1, 4_294_000_000, 4_293_999_999];
		let draw = vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
			(array as unknown as Uint32Array)[0] = seeds.shift() ?? 1;
			return array;
		});
		let start = await new Run(pageOf(world).play).create();
		draw.mockRestore();

		expect(start.seed).toBe(999_999);
	});

	test("goes back to the last dungeon, and only begins by number once there is one", async () => {
		let run = new Run(pageOf(world).play);
		run.choose();
		run.change("dungeon", "number");
		expect(run.check()).toBe(false);
		expect(run.isAsked).toBe(true);

		run.change("dungeon", "last");
		run.change("life", "one");
		expect(run.check()).toBe(true);
		let start = await run.create();
		expect(start.seed).toBe(77);
		expect(start.world.hardcore).toBe(true);
	});

	test("two of them never share a name", async () => {
		let run = new Run(pageOf(world).play);
		let names = await Promise.all([run.create(), run.create()]);

		expect(names[0]!.world.run).not.toBe(names[1]!.world.run);
	});
});

describe("the end of an only life", () => {
	let world = newWorld({ seed: 77, run: "only", hardcore: true });

	test("is buried, erased and told, and the next one there finds the grave", async () => {
		let { engine, erase, play } = pageOf(world);
		let run = new Run(play);
		await run.end();

		expect(erase).toHaveBeenCalledOnce();
		expect(run.ending).toEqual({ seed: 77, floor: 9, day: 12, hasGrave: true });
		expect(isAlive(engine.progress.world)).toBe(false);
		expect(isAlive(world)).toBe(false);

		run.choose();
		run.change("dungeon", "last");
		let next = await run.create();
		expect(next.world.grave).toMatchObject({ floor: 9, room: 2, day: 12, item: { id: "made-1" } });
		expect(isAlive(next.world)).toBe(true);
	});

	test("its dungeon is offered again after the page is opened anew", async () => {
		let { play } = pageOf(newWorld({ seed: 77, run: "one", hardcore: true }));
		await new Run(play).end();
		Object.assign(play.playthrough, { hasSave: false });
		let run = new Run(play);
		run.choose();
		await vi.waitFor(() => expect(run.last).toBe(77));
	});

	test("happens once", async () => {
		let { erase, play } = pageOf(world);
		let run = new Run(play);
		await Promise.all([run.end(), run.end()]);

		expect(erase).toHaveBeenCalledOnce();
	});

	test("a normal life goes on", async () => {
		let { erase, play } = pageOf(newWorld({ seed: 77, run: "normal" }));
		await new Run(play).end();

		expect(erase).not.toHaveBeenCalled();
	});
});

describe("the memorial", () => {
	/** Ends an only life, by the name of its playthrough. */
	async function fall(run: string): Promise<void> {
		await new Run(pageOf(newWorld({ seed: 77, run, hardcore: true })).play).end();
	}

	test("remembers every death, two in the same dungeon included, from the last one", async () => {
		await fall("first");
		await fall("second");

		let names = await visitMemorial();
		expect(names.map(({ run }) => run)).toEqual(["second", "first"]);
		expect(names[0]).toMatchObject({
			seed: 77,
			floor: 9,
			deepest: 11,
			day: 12,
			god: "tyr",
			level: 7,
			look: DEFAULT_LOOK,
			gear: { left: { id: "made-1" } },
			blow: { by: "trap", trap: "arrows" },
		});
		expect((await visitGraveyard()).graves).toHaveLength(1);
	});

	test("still has whoever lies in a grave from before it, once another one takes its place", async () => {
		let { engine } = pageOf(newWorld({ seed: 77, run: "old", hardcore: true }));
		keepGraveyard(endRun(engine.progress.world, emptyCemetery(), remainsOf(engine)).cemetery);
		expect(await visitMemorial()).toMatchObject([{ run: "old", floor: 9, day: 12, look: null }]);

		await fall("new");
		expect((await visitMemorial()).map(({ run }) => run)).toEqual(["new", "old"]);
	});

	test("writes nobody who is rescued", async () => {
		await new Run(pageOf(newWorld({ seed: 77, run: "normal" })).play).end();
		expect(await visitMemorial()).toEqual([]);
	});

	test("stays when every game of the browser is erased", async () => {
		await fall("first");
		for (let slot of takenSlots()) eraseSlot(slot);
		expect(await visitMemorial()).toHaveLength(1);
	});
});

describe("the graveyard", () => {
	test("is empty at first and when it cannot be read", async () => {
		expect(await visitGraveyard()).toEqual(emptyCemetery());
		localStorage.setItem("dungeon-game:cemetery", "{broken");
		expect(await visitGraveyard()).toEqual(emptyCemetery());
		expect(isAlive(newWorld({ seed: 1, run: "a", hardcore: true }))).toBe(true);
	});

	test("comes back as it was kept", async () => {
		let { engine } = pageOf(newWorld({ seed: 77, run: "only", hardcore: true }));
		let { cemetery } = endRun(engine.progress.world!, emptyCemetery(), remainsOf(engine));

		expect(keepGraveyard(cemetery)).toBe(true);
		expect(await visitGraveyard()).toEqual(cemetery);
	});

	test("keeps the rarest thing worn, and the weapon among equals", () => {
		let [plain, rare] = [piece("a", "common"), piece("b", "rare")];

		expect(keepsakeOf(gearWith({}))).toBeNull();
		expect(keepsakeOf(gearWith({ right: plain, feet: rare }))).toBe(rare);
		expect(keepsakeOf(gearWith({ right: plain, left: piece("c", "common") }))).toBe(plain);
	});
});

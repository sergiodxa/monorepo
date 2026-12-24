/**
 * How a playthrough begins, played through the engine: the church and its shut door, the gift of each
 * god, the Guild and the closed way down, and how someone who began before any of it goes on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { BuildingId, GodId, Progress } from "./types";

import { BAGS, BELT } from "./balance";
import { goalOf } from "./beginning";
import { Game, newProgress, NO_CONTROLS } from "./engine";
import { speciesOn } from "./foes/parties";
import { GIFTS } from "./gifts";
import { capacityOf, roomIn } from "./inventory";
import { createPart } from "./items";
import { isDone } from "./jobs";
import { DEFAULT_LOOK } from "./look";
import { readSave, SAVE_VERSION } from "./save";
import { GODS, PARTS } from "./types";
import { newWorld } from "./world/memory";
import { stratumOf } from "./world/strata";

/** Presses the button that uses what is near, and lets it go. */
function use(game: Game): void {
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Uses the altar of a god, from in front of it, and chooses them. */
function choose(game: Game, god: GodId): void {
	game.people = [];
	let altar = game.room.fixtures.find((one) => one.god === god)!;
	Object.assign(game.hero, { x: altar.x, y: altar.y + 14 });
	use(game);
	expect(game.choosing).toBe(god);
	game.chooseGod();
}

/** Walks down against the door of the room for a moment. */
function walkOut(game: Game): void {
	let door = game.room.fixtures.find((one) => one.kind === "door")!;
	Object.assign(game.hero, { x: door.x, y: door.y - 6 });
	game.step(NO_CONTROLS);
	for (let i = 0; i < 30; i++) game.step({ ...NO_CONTROLS, move: { x: 0, y: 1 } });
}

/** Takes a door of the town, or the way down. */
function enter(game: Game, way: BuildingId | "dungeon"): void {
	expect(game.place).toBe("town");
	game.people = [];
	let door = game.room.fixtures.find((one) => way === (one.building ?? one.kind))!;
	Object.assign(game.hero, { x: door.x, y: door.y + 11 });
	use(game);
}

/** Uses the counter of the building. */
function counter(game: Game): void {
	let at = game.room.fixtures.find((one) => one.kind === "counter")!;
	Object.assign(game.hero, { x: at.x, y: at.y + 12 });
	use(game);
}

/** A new playthrough whose god has given their gift, out in the streets. */
function sentBy(god: GodId, seed = 3): Game {
	let game = new Game(seed);
	choose(game, god);
	game.closeGift();
	walkOut(game);
	return game;
}

/** The kinds of what happened, in order. */
function kindsOf(game: Game): string[] {
	return game.takeEvents().map(({ kind }) => kind);
}

describe("the church", () => {
	test("is where a playthrough begins, with the armor and nothing else", () => {
		let game = new Game(3);

		expect(game).toMatchObject({ place: "interior", building: "church", errand: "god" });
		expect(game.progress.gear).toMatchObject({ right: null, left: null, body: { type: "armor" } });
		expect(game.progress.belt).toMatchObject({ potions: 0, stones: 0 });
		expect(capacityOf(game.progress, "bag")).toBe(0);
	});

	test("is where a character with one life begins, just the same", () => {
		let world = newWorld({ seed: 3, run: "one", hardcore: true });
		let game = new Game(3, newProgress({ world }));

		expect(game).toMatchObject({ building: "church", errand: "god" });
		expect(game.progress.world.hardcore).toBe(true);
		expect(game.progress).toMatchObject({ registered: false, gear: { right: null, left: null } });
		choose(game, "neith");
		game.closeGift();
		walkOut(game);
		enter(game, "dungeon");
		expect(game.gate).toEqual({ kind: "guild" });
	});

	test("keeps its door shut until a god is chosen, and says so once each time", () => {
		let game = new Game(3);
		walkOut(game);

		expect(game.building).toBe("church");
		expect(kindsOf(game).filter((kind) => kind === "barred")).toHaveLength(1);
		walkOut(game);
		expect(kindsOf(game).filter((kind) => kind === "barred")).toHaveLength(1);

		choose(game, "tyr");
		game.closeGift();
		walkOut(game);
		expect(game.place).toBe("town");
	});

	test("is where a playthrough saved before choosing opens again", () => {
		let { progress } = new Game(3);

		expect(new Game(3, structuredClone(progress))).toMatchObject({ building: "church" });
	});
});

describe("the gift", () => {
	test.each(GODS)("of %s goes straight to the hands, and the game waits", (god) => {
		let game = new Game(3);
		choose(game, god);
		let { left, right, spells } = GIFTS[god];

		expect(game.gift).toMatchObject({ god, spells, isSent: true });
		expect(game.gift!.pieces.map(({ item }) => item)).toEqual([right, left].filter(Boolean));
		expect(game.gift!.pieces.every(({ place }) => place === "worn")).toBe(true);
		expect(game.progress.gear).toMatchObject({ right, left });
		expect(game.isPaused).toBe(true);
		game.closeGift();
		expect(game).toMatchObject({ isPaused: false, errand: "guild" });
	});

	test("wears down without touching the one of the next playthrough", () => {
		let game = new Game(3);
		choose(game, "tyr");
		game.progress.gear.right!.condition = 0.1;

		expect(GIFTS.tyr.right!.condition).toBe(1);
	});
});

describe("the Guild", () => {
	test("stops whoever is not registered at the way down, and closes nothing else", () => {
		let game = sentBy("tyr");
		enter(game, "dungeon");
		expect(game).toMatchObject({ place: "town", gate: { kind: "guild" } });
		game.closeGate();

		for (let building of ["smith", "shop", "bank", "workshop", "church"] as const) {
			enter(game, building);
			expect(game.building).toBe(building);
			walkOut(game);
		}
	});

	test("registers the character with a bag, two potions and a job already taken", () => {
		let game = sentBy("neith");
		enter(game, "guild");
		counter(game);

		expect(kindsOf(game)).toContain("registered");
		expect(game).toMatchObject({ isPaused: true, errand: null, trading: null });
		let { belt, jobs } = game.progress;
		expect(game.welcome).toMatchObject({ potions: BELT.start, job: { id: jobs.taken!.id } });
		expect(belt.potions).toBe(BELT.start);
		expect(capacityOf(game.progress, "bag")).toBe(BAGS.basic.slots);
		expect(jobs.closed).toContain(jobs.taken!.id);

		game.closeWelcome();
		counter(game);
		expect(game.trading).toBe("guild");
		game.closeTrade();
		walkOut(game);
		enter(game, "dungeon");
		expect(game).toMatchObject({ place: "floor", floor: 1 });
	});

	test("gives a first job that floors 1 to 3 are enough for, in every dungeon", () => {
		for (let seed = 1; seed <= 60; seed++) {
			let game = sentBy("tyr", seed);
			enter(game, "guild");
			counter(game);
			let { goal } = game.progress.jobs.taken!;
			expect(isDone(game.progress.jobs.taken)).toBe(false);
			expect(goal.kind).not.toBe("depth");
			if (goal.kind !== "hunt") continue;
			let found = [1, 2, 3].some((floor) =>
				speciesOn(stratumOf(seed, floor, game.progress.world), floor).includes(goal.species),
			);
			expect(found, `seed ${seed}: ${goal.species}`).toBe(true);
		}
	});
});

describe("someone who began before", () => {
	/** A save written before anybody registered, with some changes. */
	async function saved(change: Partial<Progress>): Promise<Progress> {
		let { registered: _, ...progress } = { ...readyProgress(), ...change };
		let stored = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress };
		let read = await readSave(JSON.stringify(stored));
		if (!isSuccess(read)) throw read.error;
		return read.data.progress;
	}

	test("counts as registered, wakes up at home and keeps everything", async () => {
		let before = readyProgress();
		let game = new Game(3, await saved({ god: "tyr", day: 9 }));

		expect(game).toMatchObject({ place: "home", errand: null });
		expect(game.progress.gear).toEqual(before.gear);
		expect(game.progress.belt).toEqual(before.belt);
		expect(game.progress.jobs.taken).toBeNull();
	});

	test("goes in and out of the church without a god, and finds the gift in the bag", async () => {
		let game = new Game(3, await saved({ day: 9 }), { from: "church" });
		walkOut(game);
		expect(game.place).toBe("town");
		enter(game, "church");
		let worn = structuredClone(game.progress.gear);
		choose(game, "kagutsuchi");

		expect(game.gift).toMatchObject({ isSent: false, spells: ["fireball"] });
		expect(game.gift!.pieces.map(({ place }) => place)).toEqual(["bag", "bag"]);
		expect(game.progress.gear).toEqual(worn);
		expect(game.progress.bag.items.map(({ id }) => id)).toEqual(["gift-right", "gift-left"]);
	});

	test("finds in the chest what the bag has no room for", async () => {
		let progress = await saved({ day: 9 });
		let more = Array.from({ length: roomIn(progress, "bag") - 1 }, (_, i) =>
			createPart(PARTS[i]!, 1),
		);
		progress.bag.items.push(...more);
		let game = new Game(3, progress, { from: "church" });
		choose(game, "tyr");

		expect(game.gift!.pieces.map(({ place }) => place)).toEqual(["bag", "chest"]);
		expect(game.progress.chest.items.map(({ id }) => id)).toEqual(["gift-left"]);
	});
});

test("a playthrough saved between the god and the Guild goes on from there", async () => {
	let { progress } = sentBy("thor");
	let stored = JSON.stringify({ version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress });
	let read = await readSave(stored);
	if (!isSuccess(read)) throw read.error;
	let game = new Game(3, read.data.progress);

	expect(game).toMatchObject({ place: "home", errand: "guild" });
	expect(game.progress.gear.right).toMatchObject({ type: "weapon", weapon: "hammer" });
});

test("the player is pointed at the god, the Guild, the dungeon and their home, in that order", () => {
	let progress = newProgress();
	expect(goalOf(progress)).toBe("god");
	progress.god = "tyr";
	expect(goalOf(progress)).toBe("guild");
	progress.registered = true;
	expect(goalOf(progress)).toBe("dungeon");
	progress.deepest = 1;
	expect(goalOf(progress)).toBeNull();
	progress.pending.strength = 4;
	expect(goalOf(progress)).toBe("home");
	progress.attributes.strength = 4;
	expect(goalOf(progress)).toBeNull();
});

/**
 * How a playthrough begins, played through the engine: the choice of a style in the Guild, the gift of each
 * god, the register and the closed way down, and how someone who began before any of it goes on.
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
import { isSolid } from "./floor";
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

/** Chooses the style of a god, which is what the page does with the answer of the player. */
function choose(game: Game, god: GodId): void {
	game.people = [];
	game.chooseGod(god);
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

/** A new playthrough whose god has given their gift, still before the counter of the Guild. */
function sentBy(god: GodId, seed = 3): Game {
	let game = new Game(seed);
	choose(game, god);
	game.closeGift();
	return game;
}

/** The kinds of what happened, in order. */
function kindsOf(game: Game): string[] {
	return game.takeEvents().map(({ kind }) => kind);
}

describe("the first moment", () => {
	test("is in the Guild, facing the counter, with the armor and nothing else", () => {
		let game = new Game(3);
		let counter = game.room.fixtures.find(({ kind }) => kind === "counter")!;

		expect(game).toMatchObject({ place: "interior", building: "guild", errand: "god" });
		expect(game.hero.facing).toBe("up");
		expect(Math.abs(game.hero.x - counter.x)).toBeLessThan(8);
		expect(game.hero.y).toBeGreaterThan(counter.y);
		expect(game.progress.gear).toMatchObject({ right: null, left: null, body: { type: "armor" } });
		expect(game.progress.belt).toMatchObject({ potions: 0, stones: 0 });
		expect(capacityOf(game.progress, "bag")).toBe(0);
	});

	test("is the same for a character with one life", () => {
		let world = newWorld({ seed: 3, run: "one", hardcore: true });
		let game = new Game(3, newProgress({ world }));

		expect(game).toMatchObject({ building: "guild", errand: "god" });
		expect(game.progress.world.hardcore).toBe(true);
		choose(game, "neith");
		game.closeGift();
		walkOut(game);
		enter(game, "dungeon");
		expect(game.gate).toEqual({ kind: "guild" });
	});

	test("waits for a style to be chosen, and points at nothing meanwhile", () => {
		let game = new Game(3);
		let before = { x: game.hero.x, y: game.hero.y, time: game.progress.time };
		expect(game).toMatchObject({ isPaused: true, goal: null });
		for (let i = 0; i < 30; i++) game.step({ ...NO_CONTROLS, move: { x: 0, y: 1 } });
		expect({ x: game.hero.x, y: game.hero.y, time: game.progress.time }).toEqual(before);

		choose(game, "tyr");
		game.closeGift();
		expect(game).toMatchObject({ isPaused: false, goal: "guild" });
		walkOut(game);
		expect(game.place).toBe("town");
	});

	test("comes back for a playthrough saved before choosing", () => {
		let { progress } = new Game(3);
		let game = new Game(3, structuredClone(progress));

		expect(game).toMatchObject({ building: "guild", errand: "god", isChoosing: true });
	});

	test("lets nobody choose twice", () => {
		let game = sentBy("tyr");
		game.takeEvents();
		game.chooseGod("neith");

		expect(game).toMatchObject({ gift: null, progress: { god: "tyr" } });
		expect(kindsOf(game)).not.toContain("chosen");
	});
});

describe("beginning below", () => {
	test.each(GODS)("with %s has all that the first day gives, at the entrance of floor 1", (god) => {
		let slow = sentBy(god);
		counter(slow);
		let game = new Game(3);
		game.setOut(god);

		expect(game).toMatchObject({ place: "floor", floor: 1, current: 0, errand: null, gate: null });
		expect(game.gift).toMatchObject({ god, isSent: false });
		expect(game.welcome).toEqual({ ...slow.welcome, isBelow: true });
		let { belt, gear, jobs, magic } = slow.progress;
		expect(game.progress).toMatchObject({ belt, gear, jobs, magic, registered: true, day: 1 });
		expect(capacityOf(game.progress, "bag")).toBe(capacityOf(slow.progress, "bag"));

		expect(game.isPaused).toBe(true);
		game.closeGift();
		game.closeWelcome();
		expect(game.isPaused).toBe(false);
	});

	test("leaves the same dungeon as walking down to it", () => {
		let slow = sentBy("tyr");
		counter(slow);
		slow.closeWelcome();
		walkOut(slow);
		enter(slow, "dungeon");
		let game = new Game(3);
		game.setOut("tyr");

		expect(game.rooms).toEqual(slow.rooms);
	});

	test("goes up to the town as anybody does, and to the counter that knows them", () => {
		let game = new Game(3);
		game.setOut("tyr");
		game.closeGift();
		game.closeWelcome();
		let stairs = game.room.fixtures.find(({ kind }) => kind === "stairs-up")!;
		Object.assign(game.hero, { x: stairs.x, y: stairs.y });
		game.step(NO_CONTROLS);
		for (let i = 0; i < 40 && game.place === "floor"; i++)
			game.step({ ...NO_CONTROLS, move: { x: 0, y: -1 } });
		expect(game).toMatchObject({ place: "town", building: null, goal: null });

		enter(game, "guild");
		counter(game);
		expect(game.welcome).toBeNull();
	});

	test("can be saved at once, and goes on from there", () => {
		let game = new Game(3);
		game.setOut("tyr");
		expect(game.unsavable).toBeNull();
		let again = new Game(3, structuredClone(game.progress), { trip: game.describeTrip() });

		expect(again).toMatchObject({ place: "floor", floor: 1, gift: null, welcome: null });
	});

	test("is not for whoever already has a god", () => {
		let game = sentBy("tyr");
		game.setOut("neith");
		expect(game).toMatchObject({ place: "interior", progress: { god: "tyr", registered: false } });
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
		walkOut(game);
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

	test.each(["tyr", "neith", "athena", "thor", "hermes", "pollux", "ogun"] as const)(
		"with %s keeps their god and learns no spell they were not given",
		async (god) => {
			let game = new Game(3, await saved({ god, day: 9 }));

			expect(game.progress.god).toBe(god);
			expect(game.progress.library).toEqual(readyProgress().library);
			expect(game.gift).toBeNull();
		},
	);

	test("walks out of the church as it is now, wherever in the old one they were", async () => {
		let game = new Game(3, await saved({ god: "tyr", day: 9 }), { from: "church" });
		expect(isSolid(game.room, game.hero.x, game.hero.y)).toBe(false);
		walkOut(game);
		expect(game.place).toBe("town");
	});

	test("chooses a style wherever they wake up, and finds the gift in the bag", async () => {
		let game = new Game(3, await saved({ day: 9 }));
		expect(game).toMatchObject({ place: "home", errand: null });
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
		let game = new Game(3, progress);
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

test("the player is pointed at the Guild, the dungeon and their home, in that order, once they have a god", () => {
	let progress = newProgress();
	expect(goalOf(progress)).toBeNull();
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

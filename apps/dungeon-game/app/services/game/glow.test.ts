/**
 * The glow that gathers small loot, played through the engine: how it joins, its errands in a fight and out of
 * it, a full bag, the rooms the character leaves behind and a trip saved halfway.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, growthAt, readyProgress, startGame } from "../../test/game";
import { landingBy } from "../../test/heist";
import { BEFORE_ITEMS } from "../../test/old-save";

import type { Controls, Fixture, GameEvent, Item, Progress, Side, Vector } from "./types";

import { BAGS, CRYSTAL_VALUES, FIXED_STEP, GLOW, WOUNDS } from "./balance";
import { Game, NO_CONTROLS } from "./engine";
import { createFoe, sizeOf, TILE } from "./floor";
import { isAwake } from "./foes";
import { plainShield } from "./gear";
import { orbitOf } from "./glow";
import { prizeOn } from "./growing";
import { createGems, createPart } from "./items";
import { DEFAULT_LOOK } from "./look";
import { openChest } from "./loot";
import { fall } from "./pack";
import { readSave, SAVE_VERSION } from "./save";
import { RARITIES } from "./types";

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, seconds: number, controls: Partial<Controls> = {}): GameEvent[] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents();
}

/** How many times something happened. */
function count(events: ReadonlyArray<GameEvent>, kind: GameEvent["kind"]): number {
	return events.filter((event) => event.kind === kind).length;
}

/** A character with the glow in the middle of an empty room of a floor. */
function below(change: Partial<Progress> = {}, floor = 1): Game {
	let game = new Game(3, { ...readyProgress(), hasGlow: true, growth: growthAt(9), ...change });
	game.travelTo(floor);
	game.room.foes = [];
	Object.assign(game.hero, { x: 160, y: 130 });
	hold(game, 0.5);
	return game;
}

/** Leaves crystals on the floor that have just fallen. */
function drop(game: Game, ...places: Vector[]): void {
	for (let at of places) game.room.crystals.push({ ...at, size: 0, time: 0 });
}

/** A piece that takes a slot of its own. */
function piece(id: string): Item {
	return plainShield(id, "wood");
}

/** Leaves an item on the floor. */
function lay(game: Game, item: Item, at: Vector): Fixture {
	let loot: Fixture = { kind: "loot", ...at, item };
	game.room.fixtures.push(loot);
	return loot;
}

/** A bag with no room for another piece. */
function fullBag(): Progress["bag"] {
	let items = Array.from({ length: BAGS.basic.slots }, (_, index) => piece(`old-${index}`));
	return { size: "basic", items };
}

/** The items on the floor of the room. */
function loot(game: Game): Item[] {
	return game.room.fixtures.flatMap(({ item, kind }) => (kind === "loot" && item ? [item] : []));
}

/** Writes the game in the middle of its trip, and opens it again. */
async function saveAndOpen(game: Game): Promise<Game> {
	let { progress, seed } = game;
	let trip = game.describeTrip();
	let stored = JSON.stringify({
		version: SAVE_VERSION,
		seed,
		look: DEFAULT_LOOK,
		progress,
		trip,
	});
	let read = await readSave(stored);
	if (!isSuccess(read)) throw read.error;
	return new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
}

/** Walks the character into the room of the camp from the one beside it. */
function reachCamp(game: Game): void {
	let camp = game.rooms.findIndex(({ fixtures }) =>
		fixtures.some(({ kind }) => kind === "campfire"),
	);
	expect(camp).toBeGreaterThanOrEqual(0);
	let sides = {
		left: { x: 1, y: 0 },
		right: { x: -1, y: 0 },
		up: { x: 0, y: 1 },
		down: { x: 0, y: -1 },
	};
	for (let [index, room] of game.rooms.entries()) {
		for (let [side, back] of Object.entries(sides)) {
			if (room.doors[side as Side] !== camp) continue;
			game.current = index;
			room.foes = [];
			let { columns, rows } = sizeOf(room);
			let [width, height] = [columns * TILE, rows * TILE];
			let places = {
				left: { x: 4, y: 124 },
				right: { x: width - 4, y: 124 },
				up: { x: width / 2, y: 20 },
				down: { x: width / 2, y: height - 4 },
			};
			Object.assign(game.hero, places[side as Side]);
			let move = { x: -back.x, y: -back.y };
			for (let step = 0; step < 90 && game.current !== camp; step++)
				game.step({ ...NO_CONTROLS, move });
			expect(game.current).toBe(camp);
			return;
		}
	}
	throw new Error("no door leads to the camp");
}

/** The events of a kind, with where they happened. */
function where(events: ReadonlyArray<GameEvent>, kind: GameEvent["kind"]): Vector[] {
	return events.filter((event) => event.kind === kind).map(({ x, y }) => ({ x, y }));
}

/** How far the glow is from where it circles the character. */
function away({ glow, hero }: Game): number {
	let orbit = orbitOf(glow!, hero);
	return Math.hypot(glow!.x - orbit.x, glow!.y - orbit.y);
}

describe("gathering", () => {
	test("it circles the character with nothing to do", () => {
		let game = below();
		let turns = new Set<string>();
		for (let time = 0; time < 1 / GLOW.turns; time += 0.1) {
			hold(game, 0.1);
			let { x, y } = game.glow!;
			expect(Math.hypot(x - game.hero.x, y - game.hero.y)).toBeLessThanOrEqual(GLOW.orbit.x + 1);
			turns.add(`${x > game.hero.x} ${y > game.hero.y}`);
		}
		expect(turns.size).toBe(4);
	});

	test("it brings a crystal the character never walked to, and comes back", () => {
		let game = below();
		drop(game, { x: 260, y: 130 });
		let events = hold(game, 1);

		expect(where(events, "crystal")).toEqual([{ x: 260, y: 130 }]);
		expect(game).toMatchObject({ shards: 1, carried: CRYSTAL_VALUES[0], room: { crystals: [] } });
		expect(away(game)).toBeLessThan(1);
		expect(game.hero).toMatchObject({ x: 160, y: 130 });
	});

	test("it takes many things at once, one after another, and never jumps", () => {
		let game = below();
		for (let index = 0; index < 20; index++)
			drop(game, { x: 50 + (index % 10) * 22, y: index < 10 ? 90 : 160 });
		for (let index = 0; index < 5; index++) lay(game, createGems(), { x: 80 + index * 30, y: 185 });
		let from = { ...game.glow! };
		for (let step = 0; step < 4 / FIXED_STEP; step++) {
			game.step(NO_CONTROLS);
			let { x, y } = game.glow!;
			expect(Math.hypot(x - from.x, y - from.y)).toBeLessThanOrEqual(
				GLOW.speed * FIXED_STEP + 0.01,
			);
			from = { ...game.glow! };
		}
		expect(game.shards).toBe(20);
		expect(game.progress.bag.items).toEqual([createGems(5)]);
		expect(away(game)).toBeLessThan(1);
	});

	test("it works in the middle of a fight, which goes on as it would alone", () => {
		let fights = [true, false].map((hasGlow) => {
			let game = below({ hasGlow });
			game.room.foes = [createFoe(1, "skeleton", { x: 200, y: 130 })];
			drop(game, { x: 100, y: 170 });
			let events = hold(game, 1.5, { right: true });
			let foe = structuredClone(game.room.foes[0]);
			return {
				shards: game.shards,
				isAwake: game.room.foes.some(isAwake),
				foe,
				hero: { ...game.hero },
				events,
			};
		});
		let [helped, alone] = fights;
		expect(helped).toMatchObject({ shards: 1, isAwake: true });
		expect(alone!.shards).toBe(0);
		expect(helped!.foe).toEqual(alone!.foe);
		expect(helped!.hero).toEqual(alone!.hero);
		let others = helped!.events.filter(({ kind }) => kind !== "crystal");
		expect(others.map(({ kind }) => kind)).toEqual(alone!.events.map(({ kind }) => kind));
	});

	test("it never opens a chest, and leaves the piece that comes out of it", () => {
		let game = below({}, 2);
		game.room.fixtures = [{ kind: "chest", x: 100, y: 100 }];
		hold(game, 1);
		expect(game.room.fixtures[0]!.isOpen).toBeFalsy();

		let { progress } = game;
		while (openChest(game.seed, { ...progress }, { level: 1 }).item === null) progress.made++;
		Object.assign(game.hero, { x: 100, y: 112 });
		game.step(NO_CONTROLS);
		game.step({ ...NO_CONTROLS, dodge: true });
		hold(game, 1);
		expect(game.room.fixtures[0]!.isOpen).toBe(true);
		expect(loot(game).map(({ type }) => type)).not.toContain("gem");
		expect(loot(game).length).toBeGreaterThan(0);
		expect(away(game)).toBeLessThan(1);
	});

	test.each(RARITIES)(
		"a %s piece waits for the character, also as they leave the room",
		(rarity) => {
			let game = below();
			let { room } = game;
			lay(game, { ...plainShield("new", "iron"), rarity }, { x: 260, y: 130 });
			lay(game, { type: "grimoire", id: "book", spell: "fireball" }, { x: 60, y: 130 });
			expect(count(hold(game, 1), "looted")).toBe(0);
			expect(away(game)).toBeLessThan(1);
			game.recall();
			expect(room.fixtures.filter(({ kind }) => kind === "loot")).toHaveLength(2);
			expect(game.progress.bag.items).toEqual([]);
		},
	);

	test("a lost bag waits for the character", () => {
		let bag = { floor: 1, room: 0, x: 60, y: 100, crystals: 9, count: 3, coins: 5, items: [] };
		let game = below({ bags: [bag] });
		hold(game, 2);
		expect(game.progress.bags).toHaveLength(1);
		expect(game.shards).toBe(0);
	});

	test("it gathers in a room where nobody can speak or cast", () => {
		let game = below({}, 4);
		for (let floor = 4; !game.rooms.some(({ world }) => world?.kind === "quiet"); floor++)
			game.travelTo(floor);
		game.current = game.rooms.findIndex(({ world }) => world?.kind === "quiet");
		game.room.foes = [];
		game.room.crystals = [];
		drop(game, { x: game.hero.x + 60, y: game.hero.y });
		hold(game, 1.5);
		expect(game.shards).toBe(1);
	});

	test("what Hermes wants stolen stays for the character, and its guards keep their watch", () => {
		let progress = { god: "hermes" as const, deepest: 4, visited: [4] };
		let growth = growthAt(9);
		growth.mission = { state: "taken", tries: 0, god: "hermes", floor: 4 };
		let game = new Game(11, { ...readyProgress(), ...progress, growth, hasGlow: true });
		game.travelTo(4);
		let prize = prizeOn(game.rooms)!;
		game.current = prize.room;
		Object.assign(game.hero, landingBy(game.room, "left"));
		drop(game, { x: prize.x + 10, y: prize.y });
		let guards = game.room.foes.map(({ x, y }) => ({ x, y }));
		let events = hold(game, 1);

		expect(game.shards).toBe(1);
		expect(count(events, "stolen")).toBe(0);
		expect(prizeOn(game.rooms)).toEqual(prize);
		expect(game.room.foes.map(({ x, y }) => ({ x, y }))).toEqual(guards);
	});
});

describe("a bag with no room", () => {
	test("it goes to a gem, blinks red, leaves it and tells it once in the room", () => {
		let game = below({ bag: fullBag() });
		lay(game, createGems(), { x: 220, y: 130 });
		lay(game, createPart("bone"), { x: 100, y: 130 });
		let events: GameEvent[] = [];
		let wasRed = false;
		for (let step = 0; step < 4 / FIXED_STEP; step++) {
			game.step(NO_CONTROLS);
			events.push(...game.takeEvents());
			if (game.glow!.refusing === 0) continue;
			wasRed = true;
			expect([100, 220]).toContain(game.glow!.x);
		}
		expect(wasRed).toBe(true);
		expect(count(events, "full")).toBe(1);
		expect(loot(game)).toHaveLength(2);
		expect(away(game)).toBeLessThan(1);
	});

	test("it still brings the crystals, and tells of a full pouch apart", () => {
		let game = below({ bag: fullBag() });
		game.shards = BAGS.basic.crystals - 1;
		lay(game, createGems(), { x: 220, y: 130 });
		drop(game, { x: 100, y: 130 }, { x: 80, y: 130 }, { x: 60, y: 130 });
		let events = hold(game, 4);
		expect(game.shards).toBe(BAGS.basic.crystals);
		expect(game.room.crystals).toHaveLength(2);
		expect(count(events, "full")).toBe(2);
	});

	test("it goes back for the gem once there is room", () => {
		let game = below({ bag: fullBag() });
		lay(game, createGems(), { x: 220, y: 130 });
		hold(game, 2);
		game.progress.bag.items.pop();
		expect(count(hold(game, 1), "looted")).toBe(1);
		expect(loot(game)).toEqual([]);
	});

	test("what the character drops stays there, and is picked up by walking over it", () => {
		let game = below({ bag: { size: "basic", items: [createGems()] } });
		game.dropItem("gem");
		hold(game, 0.5);
		Object.assign(game.hero, { x: 100 });
		hold(game, 1);
		expect(loot(game)).toHaveLength(1);
		Object.assign(game.hero, { x: 160 });
		hold(game, 0.1);
		expect(loot(game)).toEqual([]);
	});
});

describe("leaving", () => {
	test("by a door it takes what is left, and comes in behind the character", () => {
		let game = below();
		let left = game.room;
		let side = (["left", "right"] as const).find((one) => left.doors[one] !== undefined);
		expect(side).toBeDefined();
		let isLeft = side === "left";
		lay(game, createGems(), { x: 160, y: 90 });
		drop(game, { x: 160, y: 170 }, { x: 150, y: 170 });
		Object.assign(game.hero, { x: isLeft ? 4 : sizeOf(left).columns * TILE - 4, y: 124 });
		let events: GameEvent[] = [];
		for (let step = 0; step < 60 && game.room === left; step++) {
			game.step({ ...NO_CONTROLS, move: { x: isLeft ? -1 : 1, y: 0 } });
			events.push(...game.takeEvents());
		}
		expect(game.room).not.toBe(left);
		expect(left.crystals).toEqual([]);
		expect(game.shards).toBe(2);
		expect(count(events, "looted")).toBe(1);
		expect(count(events, "crystal")).toBe(1);
		game.room.foes = [];
		hold(game, 1);
		expect(away(game)).toBeLessThan(1);
	});

	test.each([true, false])("a crystal beside the stairs, with the glow: %s", (hasGlow) => {
		let game = below({ hasGlow });
		let index = game.rooms.findIndex(({ fixtures }) =>
			fixtures.some(({ kind }) => kind === "stairs-down"),
		);
		game.current = index;
		game.room.foes = [];
		let stairs = game.room.fixtures.find(({ kind }) => kind === "stairs-down")!;
		Object.assign(game.hero, { x: stairs.x, y: stairs.y + 40 });
		game.step(NO_CONTROLS);
		drop(game, { x: stairs.x + 14, y: stairs.y });
		hold(game, 0.7, { move: { x: 0, y: -1 } });
		expect(game.floor).toBe(hasGlow ? 2 : 1);
		expect(game.shards).toBe(hasGlow ? 1 : 0);
	});

	test("by the return stone it takes what is left, and stays below", () => {
		let game = below();
		drop(game, { x: 260, y: 170 });
		game.recall();
		expect(game.place).toBe("town");
		expect(game.glow).toBeNull();
		expect(game.takeEvents().some(({ kind }) => kind === "crystal")).toBe(true);
	});

	test("after a fall, what was on the floor stays there", () => {
		let game = below();
		game.hero.wounds = WOUNDS - 1;
		drop(game, { x: 260, y: 170 });
		fall(game);
		let { room } = game;
		hold(game, 10);
		expect(room.crystals).toHaveLength(1);
	});
});

describe("joining the character", () => {
	test("it comes out of the fire of the first camp, once", () => {
		let game = below({ hasGlow: false });
		expect(game.glow).toBeNull();
		game.travelTo(2);
		expect(game.progress.hasGlow).toBe(false);
		game.travelTo(GLOW.joins);
		if (!game.progress.hasGlow) reachCamp(game);

		expect(game).toMatchObject({ isMeeting: true, progress: { hasGlow: true } });
		expect(count(game.takeEvents(), "joined")).toBe(1);
		game.closeMeeting();
		hold(game, 1);
		expect(game.isMeeting).toBe(false);
		game.travelTo(2);
		game.travelTo(GLOW.joins);
		expect(count(game.takeEvents(), "joined")).toBe(0);
	});

	test("a playthrough already past that floor has it from the start of the next trip", async () => {
		let read = await readSave(BEFORE_ITEMS);
		if (!isSuccess(read)) throw read.error;
		let { progress, seed } = read.data;
		expect(progress.hasGlow).toBe(false);
		let game = startGame(seed, { ...progress, registered: true });
		expect(game.glow).toBeNull();
		goDown(game);
		expect(game.isMeeting).toBe(true);
		expect(game.glow).not.toBeNull();
	});

	test("one that has yet to get there goes down alone", () => {
		let game = startGame(3);
		goDown(game);
		expect(game).toMatchObject({ glow: null, isMeeting: false });
	});
});

describe("a trip saved halfway", () => {
	test("keeps the glow, what lies on the floor and what was dropped on purpose", async () => {
		let game = below({ bag: { size: "basic", items: [createGems()] } });
		game.dropItem("gem");
		Object.assign(game.hero, { x: 100 });
		drop(game, { x: 260, y: 130 });
		game.step(NO_CONTROLS);
		let next = await saveAndOpen(game);

		expect(next.glow).not.toBeNull();
		expect(next.isMeeting).toBe(false);
		next.room.foes = [];
		hold(next, 2);
		expect(next.shards).toBe(1);
		expect(loot(next).map(({ id }) => id)).toEqual(["gem"]);
	});

	test("from before the glow goes on without it until the next trip", async () => {
		let game = below();
		Object.assign(game.progress, { hasGlow: false, deepest: 5 });
		let next = await saveAndOpen(game);
		expect(next.glow).toBeNull();
		next.travelTo(0);
		next.travelTo(1);
		expect(next.glow).not.toBeNull();
	});
});

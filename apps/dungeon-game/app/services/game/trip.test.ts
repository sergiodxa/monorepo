/**
 * Whole trips through the dungeon played with its buttons: stairs that go down without end, floors
 * that stay as they were left, camps, the passage between both stairs, and bags that remember where
 * they fell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, goHome, growthAt, startGame, readyProgress } from "../../test/game";
import { BEFORE_ITEMS } from "../../test/old-save";

import type { Game } from "./engine";
import type { Controls, Fixture, GameEvent, Room, ShieldItem, Side, Vector } from "./types";

import { CAMP, FIXED_STEP, WOUNDS } from "./balance";
import { NO_CONTROLS } from "./engine";
import { createFloor, createFoe, doorAt, isSolid, PASSAGE_IN } from "./floor";
import { DEFAULT_LOOK } from "./look";
import { wayTo } from "./movement";
import { readSave, SAVE_VERSION } from "./save";
import { withoutHall } from "./world/halls";
import { isCity } from "./world/strata";

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent["kind"][] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents().map((event) => event.kind);
}

/** Walks to a point of the room, around whatever stands between. */
function walkTo(game: Game, to: Vector, near: number): void {
	for (let i = 0; i < 1200 && Math.hypot(to.x - game.hero.x, to.y - game.hero.y) > near; i++) {
		game.step({ ...NO_CONTROLS, move: wayTo(game.room, game.hero, to) });
	}
	expect(Math.hypot(to.x - game.hero.x, to.y - game.hero.y)).toBeLessThanOrEqual(near);
}

/** Walks to something in the room and uses it, answering what happened. */
function use(game: Game, kind: Fixture["kind"]): GameEvent["kind"][] {
	let fixture = game.room.fixtures.find((one) => one.kind === kind);
	expect(fixture, `a ${kind} in the room`).toBeDefined();
	walkTo(game, fixture!, 22);
	hold(game, {}, 0.05);
	expect(game.nearby()?.kind).toBe(kind);
	return [...hold(game, { dodge: true }, 0.03), ...hold(game, {}, 0.05)];
}

/** Walks through a door until the next room is on the screen. */
function cross(game: Game, side: Side): void {
	let from = game.room;
	let door = doorAt(from, side);
	let past = {
		up: { x: 0, y: -36 },
		down: { x: 0, y: 7 },
		left: { x: -5, y: 4 },
		right: { x: 5, y: 4 },
	}[side];
	let out = { x: door.x + past.x, y: door.y + past.y };
	for (let i = 0; i < 1200 && game.room === from; i++) {
		game.step({ ...NO_CONTROLS, move: wayTo(game.room, game.hero, out) });
	}
	expect(game.room.id).toBe(from.doors[side]);
	hold(game, {}, 0.4);
}

/** The doors that lead from a room to the one that holds something. */
function wayThrough(rooms: Room[], from: number, kind: Fixture["kind"]): Side[] {
	let ways = new Map<number, Side[]>([[from, []]]);
	for (let [id, way] of ways) {
		if (rooms[id]!.fixtures.some((one) => one.kind === kind)) return way;
		for (let [side, next] of Object.entries(rooms[id]!.doors) as [Side, number][]) {
			if (!ways.has(next)) ways.set(next, [...way, side]);
		}
	}
	return [];
}

/** Crosses the floor, emptied of foes, to the room that holds something. */
function crossFloor(game: Game, kind: Fixture["kind"]): void {
	for (let room of game.rooms) room.foes = [];
	for (let side of wayThrough(game.rooms, game.room.id, kind)) cross(game, side);
}

/** A trip that has just reached a floor, with the ones above emptied of foes. */
function reach(floor: number, seed = 3, progress = readyProgress()): Game {
	let game = startGame(seed, progress);
	goDown(game);
	while (game.floor < floor) {
		crossFloor(game, "stairs-down");
		use(game, "stairs-down");
	}
	return game;
}

/** Wounds the character until they fall, and waits for the rescue. */
function fall(game: Game): void {
	for (let i = 0; i < WOUNDS; i++) {
		game.hero.safe = 0;
		game.strikeHero({ power: 99, direction: { x: 1, y: 0 } });
	}
	expect(hold(game, {}, 2.5)).toContain("rescued");
}

describe("on an animal", () => {
	test("goes through doors and down the stairs, and stays on with the bar it had", () => {
		let game = reach(1);
		game.room.foes = [];
		game.cheat({ kind: "lasting", cheat: "mount", isOn: true });
		Object.assign(game.hero, { x: 160, y: 120 });
		hold(game, {}, 0.05);
		hold(game, { dodge: true }, 0.03);
		hold(game, {}, 0.05);
		expect(game.hero.mount?.isRidden).toBe(true);
		game.hero.mount!.hearts = 2;
		crossFloor(game, "stairs-down");
		use(game, "stairs-down");
		expect(game.floor).toBe(2);
		expect(game.hero.mount).toMatchObject({ isRidden: true, hearts: 2 });
	});
});

describe("walking onto the stairs", () => {
	test("goes down once, and up again after letting go", () => {
		let game = reach(1);
		crossFloor(game, "stairs-down");
		walkTo(game, { x: 240, y: 78 }, 3);
		hold(game, { move: { x: 1, y: 0 } }, 1);
		expect(game.floor).toBe(2);

		game.room.foes = [];
		Object.assign(game.hero, { x: 80, y: 78 });
		hold(game, {}, 0.02);
		hold(game, { move: { x: -1, y: 0 } }, 0.4);
		expect(game.floor).toBe(1);
	});

	test("a crystal beside them is picked up first", () => {
		let game = reach(1);
		crossFloor(game, "stairs-down");
		let down = game.room.fixtures.find(({ kind }) => kind === "stairs-down")!;
		game.room.crystals.push({ x: down.x + 17, y: down.y, size: 1, time: 1 });
		walkTo(game, { x: down.x - 24, y: down.y }, 3);
		expect(hold(game, { move: { x: 1, y: 0 } }, 0.4)).toContain("crystal");
		expect(game.floor).toBe(1);

		hold(game, { move: { x: -1, y: 0 } }, 0.5);
		hold(game, { move: { x: 1, y: 0 } }, 0.6);
		expect(game.floor).toBe(2);
	});

	test("a direction still held on arriving never takes the stairs beside the character", () => {
		let game = reach(2);
		let up = game.room.fixtures.find(({ kind }) => kind === "stairs-up")!;
		game.room.foes = [];
		Object.assign(game.hero, { x: up.x - 24, y: up.y });
		hold(game, {}, 0.02);
		hold(game, { move: { x: 1, y: 0 } }, 1);

		expect(game.floor).toBe(1);
	});

	test("waits for the character to step on again when a fight ends on them", () => {
		let game = reach(1);
		crossFloor(game, "stairs-down");
		let down = game.room.fixtures.find(({ kind }) => kind === "stairs-down")!;
		let foe = createFoe(1, "bat", { x: 60, y: 150 });
		game.room.foes = [foe];
		game.alert();
		Object.assign(game.hero, { x: down.x, y: down.y });
		hold(game, {}, 0.05);
		expect(game.floor).toBe(1);

		game.room.foes = [];
		hold(game, {}, 0.5);
		expect(game.floor).toBe(1);
		hold(game, { move: { x: -1, y: 0 } }, 0.4);
		hold(game, { move: { x: 1, y: 0 } }, 0.5);
		expect(game.floor).toBe(2);
	});
});

describe("stairs", () => {
	test.each([1, 2, 3, 4, 5])("seed %i can be walked down to floor 12", (seed) => {
		let game = reach(12, seed);

		expect(game.floor).toBe(12);
		expect(game.progress.deepest).toBe(12);
		expect(game.room.id).toBe(0);
	});

	test("lead up beside the previous floor's way down, and home from floor 1", () => {
		let game = reach(2);
		use(game, "stairs-up");

		expect(game.floor).toBe(1);
		expect(game.nearby()?.kind).toBe("stairs-down");
		crossFloor(game, "stairs-up");
		expect(use(game, "stairs-up")).toContain("travelled");
		goHome(game);
		expect(game.progress.deepest).toBe(2);
	});

	test("a floor stays as it was left, and its foes return after going home", () => {
		let game = startGame(3);
		goDown(game);
		let before = game.rooms.map((room) => room.foes.length);
		crossFloor(game, "stairs-down");
		let left = game.rooms;
		game.room.crystals.push({ x: 160, y: 150, size: 0, time: 0 });
		use(game, "stairs-down");
		use(game, "stairs-up");

		expect(game.rooms).toBe(left);
		expect(game.rooms.every((room) => room.foes.length === 0)).toBe(true);
		expect(game.room.crystals).toHaveLength(1);

		crossFloor(game, "stairs-up");
		use(game, "stairs-up");
		goHome(game);
		goDown(game);
		expect(game.rooms.map((room) => room.foes.length)).toEqual(before);
	});

	test("are out of reach while a foe is awake", () => {
		let game = reach(2);
		crossFloor(game, "stairs-down");
		game.room.foes = createFloor(3, { floor: 1 })[1]!.foes;
		game.alert();
		Object.assign(game.hero, { x: 250, y: 84 });
		hold(game, { dodge: true }, 0.03);

		expect(game.floor).toBe(2);
	});
});

describe("camps", () => {
	test("open every third floor", () => {
		for (let floor = 1; floor <= 12; floor++) {
			let kinds = createFloor(5, { floor })[0]!.fixtures.map((fixture) => fixture.kind);
			expect(kinds.includes("campfire")).toBe(floor % 3 === 0);
		}
	});

	test("one rest a trip treats a wound and mends part of the armor and the shield", () => {
		let game = reach(3);
		Object.assign(game.hero, { wounds: 2, stamina: 10 });
		let { body, left } = game.progress.gear;
		body!.condition = 0.1;
		(left as ShieldItem).condition = 0.2;

		expect(use(game, "campfire")).toContain("rested");
		expect(game.hero).toMatchObject({ wounds: 2 - CAMP.wounds, shield: 0.2 + CAMP.mended });
		expect(game.hero.armor.condition).toBeCloseTo(0.1 + CAMP.mended);
		expect(game.hero.stamina).toBe(100);

		expect(game.nearby()).toBeNull();
		crossFloor(game, "stairs-down");
		use(game, "stairs-down");
		use(game, "stairs-up");
		crossFloor(game, "stairs-up");
		expect(game.room.fixtures.map((fixture) => fixture.kind)).toEqual(["stairs-up", "embers"]);
	});

	test("heal every wound, and mend no more than ever, for whoever has that aid on", () => {
		let game = reach(3);
		game.hero.wounds = 3;
		game.progress.gear.body!.condition = 0.1;
		game.aids = { warnings: false, fires: true };

		use(game, "campfire");
		expect(game.hero.wounds).toBe(0);
		expect(game.hero.armor.condition).toBeCloseTo(0.1 + CAMP.mended);
	});

	test("burn again on the next trip, and never mend past whole", () => {
		let progress = readyProgress();
		let game = reach(3, 3, progress);
		use(game, "campfire");
		expect(game.hero).toMatchObject({ wounds: 0, shield: 1, armor: { condition: 1 } });
		fall(game);

		expect(use(reach(3, 3, progress), "campfire")).toContain("rested");
	});
});

describe("the passage", () => {
	test("opens in plain sight in a safe zone, and is left beside it", () => {
		let game = reach(5, 3, readyProgress());
		crossFloor(game, "passage");
		let end = game.room;
		use(game, "passage");
		let { landing, spot } = PASSAGE_IN;

		expect(game.room.id).toBe(0);
		expect(game.hero.x).toBeCloseTo(landing.x);
		expect(game.hero.y).toBeCloseTo(landing.y);
		expect(game.room.fixtures).toContainEqual({ kind: "passage", ...spot });
		use(game, "passage");
		expect(game.room).toBe(end);
	});

	test("opens from the far side, joins both stairs and stays open", () => {
		let progress = readyProgress();
		let game = reach(1, 3, progress);
		expect(game.room.fixtures.some((fixture) => fixture.kind === "passage")).toBe(false);
		crossFloor(game, "passage");
		let end = game.room;

		expect(use(game, "passage")).toContain("opened");
		expect(game.room.id).toBe(0);
		expect(progress.passages).toEqual([1]);

		expect(use(game, "passage")).not.toContain("opened");
		expect(game.room).toBe(end);
		expect(use(game, "passage")).not.toContain("opened");
		expect(progress.passages).toEqual([1]);

		use(game, "stairs-up");
		goDown(game);
		use(game, "passage");
		expect(game.room.fixtures.some((fixture) => fixture.kind === "stairs-down")).toBe(true);
		expect(game.room.fixtures.filter((fixture) => fixture.kind === "passage")).toHaveLength(1);
	});

	/** The floors walked through by holding one direction from where a way leaves them, with every room emptied of foes. */
	function holdFrom(seed: number, floor: number, side: -1 | 1): number[] {
		let passages = Array.from({ length: 100 }, (_, index) => index + 1);
		let progress = { ...readyProgress(), growth: growthAt(60), deepest: 100, passages };
		let game = startGame(seed, progress);
		game.travelTo(floor);
		if (side === -1) Object.assign(game.hero, PASSAGE_IN.landing);
		let walked = [floor];
		hold(game, {}, 0.1);
		for (let i = 0; i < 60 * 120 && game.place === "floor" && !isCity(game.floor); i++) {
			for (let room of game.rooms) room.foes = [];
			game.step({ ...NO_CONTROLS, move: { x: side, y: 0 } });
			let now = game.place === "floor" ? game.floor : 0;
			if (now !== walked.at(-1)) walked.push(now);
		}
		return walked;
	}

	test.each([3, 7, 20])("walking only to the left leaves the dungeon, on seed %i", (seed) => {
		expect(holdFrom(seed, 14, -1)).toEqual([14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
		expect(holdFrom(seed, 74, -1).at(-1)).toBe(60);
	});

	test.each([3, 7, 20])("walking only to the right goes down to the city, on seed %i", (seed) => {
		expect(holdFrom(seed, 1, 1).at(-1)).toBe(15);
		expect(holdFrom(seed, 46, 1).at(-1)).toBe(60);
	});

	test("lets whoever walks along the wall or down the room go by its mouth", () => {
		let game = reach(1, 3, { ...readyProgress(), passages: [1] });
		for (let [at, move] of [
			[
				{ x: 286, y: 84 },
				{ x: -1, y: 0 },
			],
			[
				{ x: 264, y: 70 },
				{ x: 0, y: 1 },
			],
			[
				{ x: 264, y: 120 },
				{ x: 0, y: -0.2 },
			],
		] as const) {
			Object.assign(game.hero, at);
			hold(game, {}, 0.1);
			hold(game, { move }, 0.5);
			expect(game.room.id).toBe(0);
		}
	});

	test("opens only on its own floor", () => {
		let game = reach(2, 3, { ...readyProgress(), passages: [1] });

		expect(game.room.fixtures.some((fixture) => fixture.kind === "passage")).toBe(false);
	});
});

describe("dropped bags", () => {
	test("wait on the floor where the character fell", () => {
		let game = reach(2);
		game.carried = 10;
		fall(game);
		expect(game.progress.bags).toMatchObject([{ floor: 2, room: 0, crystals: 6 }]);

		goDown(game);
		expect(game.rooms.some((room) => room.fixtures.some((one) => one.kind === "bag"))).toBe(false);
		crossFloor(game, "stairs-down");
		use(game, "stairs-down");
		expect(use(game, "bag")).toContain("bag");
		expect(game.carried).toBe(6);
		expect(game.progress.bags).toEqual([]);
	});

	test("two on the same spot are taken together", () => {
		let bag = { floor: 1, room: 0, x: 160, y: 120, crystals: 5, count: 5, coins: 0, items: [] };
		let game = reach(1, 3, { ...readyProgress(), bags: [{ ...bag }, { ...bag, crystals: 2 }] });
		use(game, "bag");

		expect(game.carried).toBe(7);
		expect(game.room.fixtures.some((fixture) => fixture.kind === "bag")).toBe(false);
	});

	test("one whose room or doorway is gone can still be reached", () => {
		let bags = [
			{ floor: 1, room: 40, x: 160, y: 120, crystals: 5, count: 5, coins: 0, items: [] },
			{ floor: 1, room: 0, x: 160, y: 190, crystals: 3, count: 3, coins: 0, items: [] },
		];
		let game = reach(1, 3, { ...readyProgress(), bags });
		use(game, "bag");
		crossFloor(game, "stairs-down");
		use(game, "bag");

		expect(game.carried).toBe(8);
		expect(game.progress.bags).toEqual([]);
	});
});

test("a save written before floors existed goes on, with its bag on floor 1", async () => {
	let { deepest: _, passages: __, ...progress } = readyProgress();
	let stored = JSON.stringify({
		version: SAVE_VERSION,
		seed: 12,
		look: DEFAULT_LOOK,
		progress: { ...progress, day: 4, bags: [{ room: 2, x: 200, y: 120, crystals: 9 }] },
	});
	let read = await readSave(stored);
	if (!isSuccess(read)) throw read.error;
	let game = reach(1, read.data.seed, read.data.progress);
	for (let room of game.rooms) room.foes = [];
	for (let side of wayThrough(game.rooms, 0, "bag")) cross(game, side);

	expect(game.room.id).toBe(2);
	use(game, "bag");
	expect(game.carried).toBe(9);
	crossFloor(game, "passage");
	use(game, "passage");
	expect(game.progress).toMatchObject({ day: 4, deepest: 1, passages: [1], bags: [] });
});

test.each(Array.from({ length: 12 }, (_, index) => index + 1))(
	"nobody on floor %i ends inside a wall while they fight",
	(floor) => {
		for (let seed = 1; seed <= 8; seed++) {
			let game = startGame(seed);
			goDown(game);
			for (let room of createFloor(seed, { floor }).slice(1)) {
				game.rooms = [room];
				Object.assign(game.hero, { x: 160, y: 120, wounds: 0 });
				game.alert();
				for (let time = 0; time < 3; time += FIXED_STEP) {
					game.hero.safe = 1;
					game.step(NO_CONTROLS);
					for (let { x, y } of [game.hero, ...room.foes]) {
						let corners = [x - 5, x + 5].flatMap((side) => [y - 6, y].map((end) => [side, end]));
						if (corners.some(([side, end]) => isSolid(room, side!, end!))) {
							expect.fail(`seed ${seed}, room ${room.id}: someone stands in a wall at ${x}, ${y}`);
						}
					}
				}
			}
		}
	},
);

describe("a playthrough from before the strata", () => {
	test("is played for a whole trip, keeps everything and is saved again", async () => {
		let read = await readSave(BEFORE_ITEMS);
		if (!isSuccess(read)) throw read.error;
		let { look, progress, seed } = read.data;
		let game = startGame(seed, progress);
		expect(progress).toMatchObject({ day: 19, coins: 1600, god: "neith", deepest: 7 });

		goDown(game);
		for (let floor = 1; floor < 9; floor++) {
			let charted = createFloor(seed, { floor, day: 19 });
			if (floor <= 7) {
				let known = withoutHall(game.rooms);
				let hall = game.rooms.length === known.length ? {} : { down: known.length };
				expect(known.map(({ doors }) => doors)).toEqual(
					charted.map(({ doors }, id) => (id === 0 ? { ...doors, ...hall } : doors)),
				);
				expect(game.room.world?.stratum).toBe("caves");
			}
			if (floor === 4) {
				crossFloor(game, "bag");
				use(game, "bag");
				expect(game.carried).toBe(18);
			}
			crossFloor(game, "stairs-down");
			use(game, "stairs-down");
		}
		expect(game.floor).toBe(9);
		game.recall();
		goHome(game);
		use(game, "bed");
		expect(progress).toMatchObject({ day: 20, coins: 1600, crystals: 18, deepest: 9, bags: [] });
		expect(progress.gear.right).toMatchObject({ material: "steel", condition: 0.6125 });
		expect(progress.world.charted).toBe(7);

		let again = await readSave(JSON.stringify({ version: SAVE_VERSION, seed, look, progress }));
		expect(isSuccess(again) && again.data.progress).toEqual(progress);
	});
});

test("a new playthrough is walked through its first city and past it", () => {
	let game = reach(17, 2, { ...readyProgress(), growth: growthAt(2) });

	expect(game.progress).toMatchObject({ deepest: 17, world: { cities: [15] } });
});

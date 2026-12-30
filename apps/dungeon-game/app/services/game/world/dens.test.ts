/**
 * The dens of the dragons with a name: how large they are beside every other room of a boss and the lair of Tiamat, that
 * whatever is in them can be reached, and that a trip saved while they were one screen goes on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GuardSpecies } from "../foes/bosses";
import type { Progress, Room, Side } from "../types";

import { growthAt, readyProgress } from "../../../test/game";
import { DEN_FIGHT } from "../balance";
import { Game, NO_CONTROLS } from "../engine";
import {
	arrivalOn,
	cornerOf,
	createFloor,
	doorAt,
	endOf,
	isDen,
	isDoorway,
	isLair,
	isSolid,
	OPPOSITE,
	ROOM,
	sizeOf,
	spanOf,
	STEPS,
	TILE,
	wayShift,
} from "../floor";
import { bareFloor, furnishFloor } from "../floors";
import { BOSS_OF } from "../foes/bosses";
import { ABYSS_GUARDS, FIRST_GUARDED, guardOf, isOfAbyss } from "../foes/guards";
import { canRun, fits } from "../movement";
import { LAIR_SIZE } from "../tiamat/balance";
import { doorOf } from "../tiamat/lair";
import { hasKey, lairFloor } from "../tiamat/seals";

import { DEN, DEPTHS } from "./balance";
import { DEN_PLANS } from "./dens";

/** The playthroughs these look at. */
const SEEDS = [1, 5, 42] as const;

/** The first floor each dragon guards in a playthrough, by its name. */
function densOf(seed: number, progress: Progress): Map<GuardSpecies, number> {
	let floors = new Map<GuardSpecies, number>();
	for (let floor = FIRST_GUARDED; floors.size < ABYSS_GUARDS.length; floor += DEPTHS.stratum) {
		let guard = guardOf(seed, floor, progress.world);
		if (isOfAbyss(guard) && !floors.has(guard)) floors.set(guard, floor);
	}
	return floors;
}

/** Every den of the playthroughs, with its floor. */
const DENS = SEEDS.flatMap((seed) => {
	let progress = readyProgress();
	return [...densOf(seed, progress)].map(([guard, floor]) => {
		let rooms = furnishFloor(seed, progress, floor);
		return { floor, guard, progress, rooms, seed, den: rooms[endOf(rooms)]! };
	});
});

/** A game with the character in a room of a floor. */
function gameOn({ floor, progress, rooms, seed }: (typeof DENS)[number], room: Room): Game {
	let game = new Game(seed, progress);
	Object.assign(game, { place: "floor", floor });
	game.rooms = rooms;
	game.current = rooms.indexOf(room);
	return game;
}

describe("the size of the room of a boss", () => {
	test("is one, half a screen more each way, for the six dragons with a name", () => {
		expect(new Set(DENS.map(({ guard }) => guard))).toEqual(new Set(ABYSS_GUARDS));
		for (let { den } of DENS) expect(sizeOf(den)).toEqual({ columns: 30, rows: 18 });
	});

	test("stays one screen for every other boss, in the strata and in the Abyss", () => {
		let seen = new Set<GuardSpecies>();
		for (let seed of SEEDS) {
			let progress = readyProgress();
			for (let floor = DEPTHS.stratum - 1; floor < 300; floor += DEPTHS.stratum) {
				let guard = guardOf(seed, floor, progress.world);
				if (isOfAbyss(guard) || floor === DEPTHS.last) continue;
				seen.add(guard);
				let rooms = bareFloor(seed, progress, floor);
				expect(sizeOf(rooms[endOf(rooms)]!)).toEqual({ columns: 20, rows: 12 });
			}
		}
		let others = Object.values(BOSS_OF).filter((species) => !isOfAbyss(species));
		expect(seen).toEqual(new Set(others));
	});

	test("is between the one of any other and the lair of Tiamat, which keeps its own", () => {
		let progress = readyProgress();
		let lair = bareFloor(1, progress, lairFloor(1, progress.world)!).find(isLair)!;
		expect(sizeOf(lair)).toEqual({ columns: 40, rows: 24 });
		expect(DEN.columns * 2).toBe(ROOM.columns + LAIR_SIZE.columns);
		expect(DEN.rows * 2).toBe(ROOM.rows + LAIR_SIZE.rows);
	});
});

test("the rest of the floor stays as its seed made it", () => {
	for (let { den, floor, progress, rooms, seed } of DENS) {
		let made = createFloor(seed, { day: progress.day, floor, world: progress.world });
		for (let [id, room] of made.entries()) {
			if (id === den.id) continue;
			for (let [side, next] of Object.entries(room.doors)) {
				expect(rooms[id]!.doors[side as Side]).toBe(next);
			}
			expect(rooms[id]!.at).toEqual(room.at);
			expect(rooms[id]!.world!.kind).toBe(room.world!.kind);
		}
	}
});

test("whoever and whatever is in a den stands on its floor, off its pillars", () => {
	for (let { den, guard } of DENS) {
		let boss = den.foes.find(({ species }) => species === guard)!;
		expect(boss).toMatchObject({ x: 240, y: 172 });
		for (let foe of den.foes) expect(fits(den, foe)).toBe(true);
		for (let one of den.world!.fixtures) {
			if (one.kind !== "lair-door") expect(isSolid(den, one.x, one.y - 3)).toBe(false);
		}
		expect(den.world!.ground.map((row) => row.length)).toEqual(den.tiles.map((row) => row.length));
		for (let { x } of den.world!.veins) expect(den.tiles[2]![Math.floor(x / TILE)]).toBe("#");
	}
});

test("a den has dry, bare floor, where its room of one screen had the rules of the floor on it", () => {
	let bare = (room: Room) => /^\.+$/.test(room.world!.ground.join(""));
	let made = DENS.map(({ den, floor, progress, seed }) => {
		let setting = { day: progress.day, floor, world: progress.world };
		return createFloor(seed, setting)[den.id]!;
	});
	expect(made.every(bare)).toBe(false);
	expect(DENS.every(({ den }) => bare(den))).toBe(true);
});

test("each dragon has a den of its own, the same on any floor", () => {
	let plans = new Map<GuardSpecies, Set<string>>();
	for (let { den, guard } of DENS) {
		expect(den.world!.den).toBe(guard);
		let inside = den.tiles.slice(3, -1).map((row) => row.slice(1, -1));
		let plan = [den.world!.style, ...inside].join("\n");
		plans.set(guard, (plans.get(guard) ?? new Set()).add(plan));
	}
	for (let [guard, own] of plans) expect(own.size, guard).toBe(1);
	let all = [...plans.values()].flatMap((own) => [...own]);
	expect(new Set(all).size).toBe(ABYSS_GUARDS.length);
	expect(new Set(all.map((plan) => plan.split("\n")[0])).size).toBe(ABYSS_GUARDS.length);
});

test("the pillars leave the middle free, and none stands beside another", () => {
	for (let { style: _style, pillars } of Object.values(DEN_PLANS)) {
		for (let [column, row] of pillars) {
			expect(Math.hypot((column - 14.5) * TILE, (row - 10.25) * TILE)).toBeGreaterThan(80);
			let near = pillars.filter(([x, y]) => Math.hypot(x - column, y - row) < 3);
			expect(near).toHaveLength(1);
		}
	}
});

test("its ways keep their distance to the corners, and whoever takes them comes out beside them", () => {
	for (let { den, rooms } of DENS) {
		let way = (kind: string) => den.fixtures.find((one) => one.kind === kind)!;
		expect(way("stairs-down").x).toBe(DEN.columns * TILE - 56);
		expect(way("passage").x).toBe(56);
		let at = arrivalOn(rooms, "below");
		expect(at).toEqual({ room: den.id, x: DEN.columns * TILE - 80, y: 78 });
		expect(fits(den, at)).toBe(true);
		expect(canRun(den, at, { x: 80, y: 78 })).toBe(true);
	}
});

test("its only door is in the middle of its side, in line with the room before it", () => {
	let sides = new Set<Side>();
	for (let one of DENS) {
		let { den, rooms } = one;
		let [side] = Object.keys(den.doors) as Side[];
		sides.add(side!);
		expect(Object.keys(den.doors)).toHaveLength(1);
		expect(spanOf(den)).toEqual({ across: 1, down: 1 });
		expect(wayShift(den, side!)).toBe(0);
		let before = rooms[den.doors[side!]!]!;
		let [mine, theirs] = [doorAt(den, side!), doorAt(before, OPPOSITE[side!])];
		let [own, other] = [cornerOf(rooms, den), cornerOf(rooms, before)];
		let step = STEPS[side!];
		let gap = { x: other.x + theirs.x - own.x - mine.x, y: other.y + theirs.y - own.y - mine.y };
		expect(step.x === 0 ? gap.x : gap.y).toBe(0);
		expect(step.x === 0 ? gap.y * step.y : gap.x * step.x).toBeGreaterThan(0);

		let game = gameOn(one, den);
		den.foes = [];
		before.foes = [];
		Object.assign(game.hero, { x: mine.x + step.x * -14, y: mine.y - step.y * 14 + 2 });
		for (let tick = 0; tick < 120 && game.room === den; tick++) {
			game.step({ ...NO_CONTROLS, move: step });
		}
		expect(game.room).toBe(before);
		expect(fits(before, game.hero)).toBe(true);
		let back = STEPS[OPPOSITE[side!]];
		for (let tick = 0; tick < 240 && game.room === before; tick++) {
			game.step({ ...NO_CONTROLS, move: back });
		}
		expect(game.room).toBe(den);
		expect(fits(den, game.hero)).toBe(true);
	}
	expect(sides.size).toBeGreaterThan(1);
});

test("the door of the lair is in the middle of the wall of Fafnir, or beside the door already there", () => {
	let doors = SEEDS.flatMap((seed) => {
		let progress = readyProgress();
		let floor = lairFloor(seed, progress.world)!;
		progress.world = { ...progress.world, bosses: [{ floor, day: 1 }] };
		expect(hasKey(seed, progress.world)).toBe(true);
		let rooms = bareFloor(seed, progress, floor);
		let den = rooms[endOf(rooms)]!;
		return [{ den, door: doorOf(den)! }];
	});
	for (let { den, door } of doors) {
		expect(isDen(den)).toBe(true);
		expect(door.x).toBe(den.doors.up === undefined ? 240 : 184);
		expect(den.tiles[2]![Math.floor(door.x / TILE)]).toBe("#");
	}
});

test("a grave dug in a den is where its owner fell, past the size of one screen too", () => {
	let progress = readyProgress();
	let floor = densOf(1, progress).get("typhon")!;
	let room = endOf(bareFloor(1, progress, floor));
	let grave = { seed: 1, run: "old", floor, room, god: null, day: 1, item: null, x: 400, y: 240 };
	progress.world = { ...progress.world, grave };
	let den = bareFloor(1, progress, floor)[room]!;
	expect(den.world!.fixtures.find(({ kind }) => kind === "grave")).toMatchObject({
		x: 400,
		y: 240,
	});
});

test("a trip saved in a den of one screen goes on in the larger one, with everybody off its pillars", () => {
	let [first] = DENS;
	let { den, floor, seed } = first!;
	let progress = { ...readyProgress(), growth: growthAt(60), deepest: floor };
	let start = new Game(seed, progress);
	start.travelTo(floor);
	expect(start.floor).toBe(floor);
	start.current = endOf(start.rooms);
	start.room.visited = true;
	let [[column, row]] = DEN_PLANS[den.world!.den!].pillars as [[number, number]];
	let pillar = { x: column * TILE + 8, y: row * TILE + 12 };
	expect(isSolid(start.room, pillar.x, pillar.y)).toBe(true);
	let trip = structuredClone(start.describeTrip()!);
	Object.assign(trip, pillar);
	let game = new Game(seed, structuredClone(progress), { trip });
	expect(game.place).toBe("floor");
	expect(isDen(game.room)).toBe(true);
	expect(fits(game.room, game.hero)).toBe(true);
	for (let foe of game.room.foes) expect(fits(game.room, foe)).toBe(true);
});

test("the attacks that cover the whole room begin from any corner of it", () => {
	let floor = { x: (DEN.columns - 2) * TILE, y: (DEN.rows - 4) * TILE };
	expect(DEN_FIGHT.reach).toBeGreaterThan(Math.hypot(floor.x, floor.y));
	expect(isDoorway({ tiles: DENS[0]!.den.tiles }, 240, 172)).toBe(false);
});

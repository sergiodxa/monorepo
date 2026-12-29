/**
 * The floors kings take: when one is taken and how it ends, who holds its rooms and how they fill again, the
 * stairs that wait for the king to fall, and what a save keeps of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { validate } from "@sdxc/validate";
import { describe, expect, test } from "vitest";

import type { EconomyProgress, Stirring } from "../economy/state";
import type { Foe, Progress, Room } from "../types";

import { run, wound } from "../../../test/foes";
import { growthAt, readyProgress } from "../../../test/game";
import { enterRoom } from "../below";
import { TAKING, WANDERING } from "../economy/balance";
import { containmentJobs, stirToday, takeContainment } from "../economy/outbreaks";
import { ECONOMY, newEconomy } from "../economy/state";
import { freeFloor, takenOn } from "../economy/taken";
import { wanderToday } from "../economy/weekly";
import { Game } from "../engine";
import { furnishFloor } from "../floors";
import { hasGuard } from "../reach";
import { hasBoss, hasSafeZone, isCity, stratumOf } from "../world/strata";

import type { KingSpecies } from "./kinds";

import { GARRISON } from "./balance";
import { isKing, KINGS } from "./kinds";
import { KING_RECORDS, kingsIn } from "./kings";

/** The floor the tests have taken, of common rooms. */
const FLOOR = 6;

/** Who may turn up in any room, whoever holds it. */
const PASSING: ReadonlySet<string> = new Set(["golden-slime", "mimic"]);

/** A king that has taken the floor of the tests. */
function takenBy(species: KingSpecies): Stirring {
	return {
		id: "king-9",
		kind: "king",
		floor: FLOOR,
		species,
		since: 9,
		isKnown: false,
		isPosted: false,
	};
}

/** A playthrough on its tenth day whose sixth floor belongs to a king. */
function ruled(species: KingSpecies): Progress {
	let progress = { ...readyProgress(), deepest: 9, day: 10, growth: growthAt(12) };
	progress.economy = { ...progress.economy, stirrings: [takenBy(species)] };
	return progress;
}

/** The character on the taken floor. */
function visit(species: KingSpecies, seed = 7): Game {
	let game = new Game(seed, ruled(species));
	game.travelTo(FLOOR);
	return game;
}

/** The king of some rooms with the room where it stands. */
function throneOf(rooms: ReadonlyArray<Room>): { king: Foe; room: Room } {
	let room = rooms.find(({ foes }) => foes.some(({ species }) => isKing(species)))!;
	return { king: room.foes.find(({ species }) => isKing(species))!, room };
}

/** The rooms held by a garrison. */
function heldIn({ rooms }: Game): Room[] {
	return rooms.filter(({ world }) => ["combat", "hazard", "nest"].includes(world!.kind));
}

/** Takes the character to a room, as one of its doors does. */
function enter(game: Game, id: number): void {
	game.current = id;
	enterRoom(game);
}

/** Passes days for an economy, and answers how each one left it. */
function passDays(economy: EconomyProgress, days: number, seed = 3): EconomyProgress[] {
	let seen: EconomyProgress[] = [economy];
	for (let day = 1; day <= days; day++) {
		let before = seen.at(-1)!;
		let account = { coins: 0, reputation: 0, day, deepest: 12, economy: before };
		let { stirrings } = stirToday(account, {
			seed,
			speciesAt: () => ["skeleton"],
			kingsAt: (floor) => kingsIn(stratumOf(seed, floor)),
		});
		seen.push({ ...before, stirrings });
	}
	return seen.slice(1);
}

describe("a floor is taken", () => {
	test("on some day, by a king of that floor, where nothing else stirs", () => {
		for (let seed = 1; seed <= 12; seed++) {
			for (let { stirrings } of passDays(newEconomy(), 40, seed)) {
				let kings = stirrings.filter(({ kind }) => kind === "king");
				expect(kings.length).toBeLessThanOrEqual(1);
				let [king] = kings;
				if (king === undefined) continue;
				let { floor, species } = king;
				expect(isCity(floor) || hasBoss(floor) || hasSafeZone(floor)).toBe(false);
				expect(kingsIn(stratumOf(seed, floor))).toContain(species);
				expect(stirrings.filter((one) => one.floor === floor)).toEqual([king]);
			}
		}
	});

	test("until its king falls, and another one waits some days", () => {
		let days = passDays(newEconomy(), 60);
		let first = days.findIndex(({ stirrings }) => stirrings.some(({ kind }) => kind === "king"));
		expect(first + 1).toBeGreaterThanOrEqual(TAKING.first);
		let king = days[first]!.stirrings.find(({ kind }) => kind === "king")!;
		for (let { stirrings } of days.slice(first)) expect(stirrings).toContainEqual(king);

		let freed = freeFloor(days[first]!, king.floor, 1);
		expect(takenOn(freed, king.floor)).toBeNull();
		let after = passDays(freed, TAKING.rests, 5);
		expect(after.flatMap(({ stirrings }) => stirrings).some(({ kind }) => kind === "king")).toBe(
			false,
		);
	});

	test("only where the character has already been", () => {
		let account = { coins: 0, reputation: 0, day: 30, deepest: 2, economy: newEconomy() };
		for (let seed = 1; seed < 40; seed++) {
			let { stirrings } = stirToday(account, {
				seed,
				speciesAt: () => ["skeleton"],
				kingsAt: () => ["slime-king"],
			});
			expect(stirrings.some(({ kind }) => kind === "king")).toBe(false);
		}
	});
});

test("a wanderer never comes to it, even when something stirs on every floor nearby", () => {
	let busy = [7, 8].map((floor): Stirring => {
		return { ...takenBy("lich"), id: `rare-${floor}`, kind: "rare", species: "rat", floor };
	});
	let economy = { ...newEconomy(), stirrings: [takenBy("lich"), ...busy] };
	for (let seed = 1; seed <= 20; seed++) {
		let { begun } = wanderToday({ day: WANDERING.every - 1, deepest: 8, economy }, seed);
		expect(begun).toHaveLength(1);
		expect(begun[0]!.floor).not.toBe(FLOOR);
	}
});

describe.each(KINGS)("a floor the %s has taken", (species) => {
	test("has it before the stairs down, which are shut, and its own in every room", () => {
		for (let seed = 1; seed <= 6; seed++) {
			let game = visit(species, seed);
			let { king, room } = throneOf(game.rooms);
			expect(king.species).toBe(species);
			expect(room.fixtures.some(({ kind }) => kind === "stairs-down")).toBe(true);
			expect(hasGuard(room)).toBe(true);
			let { court } = KING_RECORDS[species];
			for (let held of heldIn(game)) {
				expect(held.foes.length).toBeGreaterThanOrEqual(GARRISON.few);
				expect(held.world!.shut).toBe(false);
				for (let foe of held.foes.filter(({ species }) => !PASSING.has(species))) {
					if (court.length > 0) expect(court).toContain(foe.species);
					else expect(foe.species).toMatch(/slime$/);
				}
			}
		}
	});

	test("fills again the rooms the character leaves, with foes that leave no items", () => {
		let game = visit(species);
		let [room, other] = heldIn(game);
		let count = room!.foes.length;
		enter(game, room!.id);
		room!.foes = [];
		enter(game, other!.id);
		expect(room!.foes).toHaveLength(count);
		for (let foe of room!.foes) expect(foe).toMatchObject({ isSpawned: true, serves: true });

		enter(game, 0);
		expect(room!.foes).toHaveLength(count);
	});

	test("is free once it falls: the stairs open, nobody comes back, and the day is noted", () => {
		let game = visit(species);
		let { king, room } = throneOf(game.rooms);
		enter(game, room.id);
		let kinds: string[] = [];
		for (let hit = 0; hit < 60 && room.foes.includes(king); hit++) {
			game.hero.wounds = 0;
			wound(game, king);
			kinds.push(...run(game, 0.2));
		}
		expect(kinds).toContain("freed");
		expect(hasGuard(room)).toBe(false);
		expect(takenOn(game.progress.economy, FLOOR)).toBeNull();
		expect(game.progress.economy.freed).toBe(10);

		let [held] = heldIn(game);
		held!.foes = [];
		enter(game, 0);
		expect(held!.foes).toHaveLength(0);
	});
});

/** Fells every foe of the room at once, a king included. */
function clear(game: Game): string[] {
	let kinds: string[] = [];
	for (let turn = 0; turn < 80 && game.room.foes.length > 0; turn++) {
		game.hero.wounds = 0;
		for (let foe of game.room.foes.slice()) {
			if (isKing(foe.species)) wound(game, foe);
			else game.trapFoe(foe, { power: 99, direction: { x: 1, y: 0 } });
		}
		kinds.push(...run(game, 0.2));
	}
	expect(game.room.foes).toEqual([]);
	return kinds;
}

/** Stands the character before the stairs down of the room and presses the button. */
function tryStairs(game: Game): string[] {
	let { x, y } = game.room.fixtures.find(({ kind }) => kind === "stairs-down")!;
	Object.assign(game.hero, { x, y: y + 14, wounds: 0 });
	run(game, 0.05);
	return run(game, 0.05, { controls: { dodge: true } });
}

test("a taken floor from beginning to end: a day takes it, its rooms fill again, and its king frees it", () => {
	let progress = { ...readyProgress(), deepest: 9, day: 10, growth: growthAt(12) };
	let taken = passDays(newEconomy(), 40, 7).find(({ stirrings }) =>
		stirrings.some(({ kind }) => kind === "king"),
	)!;
	let { floor, species } = taken.stirrings.find(({ kind }) => kind === "king")!;
	progress.economy = { ...progress.economy, stirrings: taken.stirrings };
	let game = new Game(7, progress);
	game.travelTo(floor);
	let { king, room: throne } = throneOf(game.rooms);
	expect(king.species).toBe(species);

	let [held, other] = heldIn(game);
	enter(game, held!.id);
	let count = held!.foes.length;
	expect(count).toBeGreaterThanOrEqual(3);
	clear(game);
	enter(game, other!.id);
	expect(held!.foes).toHaveLength(count);
	enter(game, held!.id);
	clear(game);

	enter(game, throne.id);
	expect(hasGuard(throne)).toBe(true);
	tryStairs(game);
	expect(game.floor).toBe(floor);

	expect(clear(game)).toContain("freed");
	expect(takenOn(progress.economy, floor)).toBeNull();
	for (let room of [held!, other!]) {
		enter(game, room.id);
		clear(game);
	}
	enter(game, throne.id);
	expect([held!, other!, throne].flatMap(({ foes }) => foes)).toEqual([]);

	tryStairs(game);
	expect(game.floor).toBe(floor + 1);
});

test("a floor walked before the king came does not fill", () => {
	let game = visit("goblin-king");
	let { room } = throneOf(game.rooms);
	room.foes = [];
	let [held] = heldIn(game);
	held!.foes = [];
	enter(game, 0);
	expect(held!.foes).toHaveLength(0);
});

test("the floor is the same on another day, with its king in the same place", () => {
	let progress = ruled("rat-king");
	let today = throneOf(furnishFloor(7, progress, FLOOR)).king;
	let later = throneOf(furnishFloor(7, { ...progress, day: 24 }, FLOOR)).king;
	expect([later.x, later.y, later.species]).toEqual([today.x, today.y, today.species]);
});

test("a trip taken up again keeps who came back to a room, and the king", () => {
	let game = visit("lich");
	let [room, other] = heldIn(game);
	enter(game, room!.id);
	room!.foes = [];
	enter(game, other!.id);
	let trip = game.describeTrip()!;
	let again = new Game(7, structuredClone(game.progress), { trip });
	let namesOf = ({ foes }: Room) => foes.map(({ serves, species }) => [species, serves]);
	expect(namesOf(again.rooms[room!.id]!)).toEqual(namesOf(room!));
	expect(throneOf(again.rooms).king.species).toBe("lich");
});

test("the Guild pays once for the king, for one to beat", () => {
	let progress = ruled("lich");
	let [job] = containmentJobs(progress);
	expect(job!.goal).toEqual({ kind: "hunt", species: "lich", count: 1 });
	progress.economy = takeContainment(progress.economy, job!);
	expect(containmentJobs(progress)).toEqual([]);
	expect(takenOn(progress.economy, FLOOR)).toMatchObject({ isKnown: true, isPosted: true });
});

test("a save from before the floors were taken is read with none", async () => {
	let { freed: _, ...old } = newEconomy();
	let read = await validate(old, ECONOMY);
	if (read.status !== "success") throw new Error("The save was not read");
	expect(read.data).toEqual({ ...newEconomy(), freed: 0 });
});

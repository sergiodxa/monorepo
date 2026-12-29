/**
 * The veterans played through the engine: which floors have one, that it is always the same, that it leaves
 * the rest of its floor alone, and what becomes of it when it falls or beats the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Foe, GameEvent, Progress, Room } from "../types";

import { growthAt, readyProgress } from "../../../test/game";
import { Game, NO_CONTROLS } from "../engine";
import { furnishFloor } from "../floors";
import { hasName } from "../foes/state";
import { traitsOn } from "../foes/traits";
import { isEquipment } from "../items";
import { DEFAULT_LOOK } from "../look";
import { placeRivals } from "../rivals/rivals";
import { canBeRival } from "../rivals/state";
import { TITLES } from "../rivals/titles";
import { readSave, SAVE_VERSION } from "../save";
import { RARITIES } from "../types";
import { isCity, isThreshold } from "../world/strata";

import type { Veteran } from "./state";

import { VETERANS } from "./balance";
import { placeVeteran } from "./placing";
import { chanceOn, veteranOf, veteranOn, veteranPower } from "./veterans";

/** Many playthroughs, by their seeds. */
const SEEDS = Array.from({ length: 60 }, (_, index) => index + 1);

/** The first floor from another on that has a veteran on a seed. */
function floorFrom(from: number, seed = 3): number {
	let floor = from;
	while (veteranOf(seed, readyProgress(), floor) === null) floor++;
	return floor;
}

/** A floor of a playthrough with everything common on it, and its veteran. */
function floorOf(seed: number, floor: number, progress: Progress = readyProgress()): Room[] {
	let rooms = furnishFloor(seed, progress, floor);
	placeVeteran(seed, progress, { floor, rooms });
	return rooms;
}

/** The veterans of some rooms. */
function veteransIn(rooms: ReadonlyArray<Room>): Foe[] {
	return rooms.flatMap(({ foes }) => foes.filter(({ veteran }) => veteran !== undefined));
}

/** A game on a floor, with the character in the room of its veteran. */
function meet(floor = floorFrom(12), progress: Partial<Progress> = {}): { foe: Foe; game: Game } {
	let game = new Game(3, { ...readyProgress(), growth: growthAt(9), ...progress });
	game.travelTo(floor);
	let room = game.rooms.find((one) => veteransIn([one]).length > 0)!;
	game.current = room.id;
	room.visited = true;
	let [foe] = veteransIn([room]);
	Object.assign(game.hero, { x: foe!.x, y: foe!.y + 40, wounds: 0 });
	return { foe: foe!, game };
}

/** Plays until something happens, and answers it. */
function until(game: Game, kind: GameEvent["kind"], seconds = 30): GameEvent {
	for (let time = 0; time < seconds; time += 1 / 60) {
		game.step(NO_CONTROLS);
		let found = game.takeEvents().find((event) => event.kind === kind);
		if (found !== undefined) return found;
	}
	throw new Error(`${kind} never happened`);
}

/** Has a foe beat a character with little life left, and waits for the rescue. */
function lose(game: Game, foe: Foe): GameEvent {
	foe.action = { kind: "hunt", time: 0 };
	Object.assign(game.hero, { x: foe.x, y: foe.y + 20, wounds: 2, facing: "down" });
	return until(game, "rescued", 60);
}

/** Hits a foe with clean blows until it falls. */
function beat(game: Game, foe: Foe): void {
	for (let i = 0; i < 200 && game.room.foes.includes(foe); i++) {
		foe.armor.condition = 0;
		game.strikeFoe(foe, { power: 80, direction: { x: 0, y: 1 } });
	}
	expect(game.room.foes).not.toContain(foe);
}

/** The game that opens from the save of another. */
async function reopen(game: Game): Promise<Game> {
	let { progress, seed } = game;
	let trip = game.place === "floor" ? game.describeTrip() : null;
	let read = await readSave(
		JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip }),
	);
	if (!isSuccess(read)) throw read.error;
	return new Game(seed, read.data.progress, { trip: read.data.trip });
}

describe("the floors with a veteran", () => {
	test("begin at the tenth, are more and more, and are all of the Abyss", () => {
		let progress = readyProgress();
		let share = (floor: number) =>
			SEEDS.filter((seed) => veteranOf(seed, progress, floor) !== null).length / SEEDS.length;
		for (let floor = 1; floor < 10; floor++) expect(share(floor)).toBe(0);
		expect(chanceOn(10)).toBe(VETERANS.chance.from.share);
		expect(chanceOn(35)).toBeGreaterThan(chanceOn(20));
		expect(share(61)).toBeGreaterThan(share(11) + 0.3);
		for (let floor = 76; floor < 100; floor++) expect(share(floor)).toBe(isCity(floor) ? 0 : 1);
	});

	test("are never a city nor a threshold", () => {
		for (let floor = 1; floor < 200; floor++) {
			if (isCity(floor) || isThreshold(floor)) expect(chanceOn(floor)).toBe(0);
		}
	});
});

describe("a veteran", () => {
	test("is the same every time, and of a kind that can be a rival", () => {
		for (let seed of SEEDS.slice(0, 12)) {
			for (let floor = 10; floor < 95; floor += 7) {
				let veteran = veteranOf(seed, readyProgress(), floor);
				let later = { ...readyProgress(), day: 90, deepest: 120 };
				expect(veteranOf(seed, later, floor)).toEqual(veteran);
				if (veteran === null) continue;
				expect(canBeRival(veteran.species)).toBe(true);
				expect(veteran.title.id).toMatch(/^old\./);
				expect(veteran.traits.length).toBeLessThanOrEqual(traitsOn(floor));
			}
		}
	});

	test("has a title of its own step, and all of them come up", () => {
		let seen = new Set<string>();
		for (let seed of SEEDS) {
			for (let floor = 76; floor < 90; floor++) {
				let veteran = veteranOf(seed, readyProgress(), floor);
				if (veteran !== null) seen.add(veteran.title.id);
			}
		}
		expect(seen.size).toBe(TITLES.old.length);
	});

	test("shares its title with none of the floors near it", () => {
		let progress = readyProgress();
		for (let seed of SEEDS.slice(0, 12)) {
			let titles = Array.from({ length: TITLES.old.length }, (_, index) => {
				return veteranOf(seed, progress, 76 + index)?.title.id ?? `none-${index}`;
			});
			expect(new Set(titles).size).toBe(titles.length);
		}
	});

	test("shares its name with no other of its playthrough down to floor 100", () => {
		let names = Array.from({ length: 100 }, (_, floor) => veteranOf(5, readyProgress(), floor + 1))
			.filter((one): one is Veteran => one !== null)
			.map(({ name }) => name);
		expect(new Set(names).size).toBe(names.length);
	});

	test("takes one common room with open doors, and leaves the rest as it was", () => {
		let found = 0;
		for (let seed of SEEDS.slice(0, 10)) {
			for (let floor of [11, 14, 21, 38, 59, 74, 80, 89]) {
				let before = furnishFloor(seed, readyProgress(), floor);
				let rooms = floorOf(seed, floor);
				let mine = rooms.filter((room) => veteransIn([room]).length > 0);
				expect(mine.length).toBeLessThanOrEqual(1);
				for (let { id, foes, world } of mine) {
					found++;
					expect(id).toBeGreaterThan(0);
					expect(world?.kind).not.toMatch(/^(champion|boss|safe|threshold)$/);
					expect(world?.shut).not.toBe(true);
					expect(foes.filter(({ rare }) => !rare)).toHaveLength(1);
				}
				let others = (all: Room[]) => all.filter(({ id }) => id !== mine[0]?.id);
				expect(others(rooms)).toEqual(others(before));
			}
		}
		expect(found).toBeGreaterThan(30);
	});

	test("keeps out of the room of a rival, and there is none with every room taken", () => {
		let floor = floorFrom(12);
		let home = floorOf(3, floor).find((room) => veteransIn([room]).length > 0)!.id;
		let progress = readyProgress();
		progress.rivals.waiting.push({
			id: "rival-1",
			name: "Test",
			species: "skeleton",
			floor,
			room: home,
			x: 160,
			y: 96,
			rank: 1,
			traits: [],
			holds: {
				crystals: 9,
				count: 1,
				items: [],
			},
		});
		let rooms = furnishFloor(3, progress, floor);
		placeRivals(3, progress, { floor, rooms });
		placeVeteran(3, progress, { floor, rooms });
		expect(rooms[home]!.foes.filter(hasName)).toHaveLength(1);
		expect(veteransIn(rooms)).toHaveLength(1);
		expect(veteransIn([rooms[home]!])).toEqual([]);

		let full = furnishFloor(3, readyProgress(), floor);
		for (let { foes } of full) for (let foe of foes) foe.rival = "somebody";
		placeVeteran(3, readyProgress(), { floor, rooms: full });
		expect(veteransIn(full.filter(({ foes }) => foes.length > 1))).toEqual([]);
	});

	test("is stronger the deeper it lives", () => {
		let powers = [12, 40, 70].map((floor) => veteranPower(floor));
		for (let [index, power] of powers.slice(1).entries()) {
			expect(power.life.near).toBeGreaterThan(powers[index]!.life.near);
			expect(power.might).toBeGreaterThan(powers[index]!.might);
		}
	});
});

describe("beating one", () => {
	test("leaves a good piece and a gem, tells its name and is for good", async () => {
		let { foe, game } = meet();
		let { floor } = game;
		beat(game, foe);
		let told = game.takeEvents().find(({ kind }) => kind === "veteran-beaten");
		expect(told?.veteran).toBe(foe.veteran);
		let pieces = game.room.fixtures.flatMap(({ item }) =>
			item !== undefined && isEquipment(item) ? [item] : [],
		);
		let least = RARITIES.indexOf(VETERANS.least);
		expect(pieces.some(({ rarity }) => RARITIES.indexOf(rarity) >= least)).toBe(true);
		expect(game.progress.veterans.gone).toEqual([floor]);
		expect(game.progress.bestiary.fallen[0]).toMatchObject({
			kind: "veteran",
			name: foe.veteran!.name,
			title: foe.veteran!.title,
			floor,
		});
		expect(veteransIn((await reopen(game)).rooms)).toEqual([]);
		expect(veteranOn(3, game.progress, floor)).toBeNull();
		expect(veteransIn(floorOf(3, floor, game.progress))).toEqual([]);
	});

	test("a trip saved before it goes on with the same one, wherever it had walked", async () => {
		let { foe, game } = meet();
		foe.x += 6;
		foe.life -= 3;
		let [again] = veteransIn((await reopen(game)).rooms);
		expect(again).toMatchObject({ veteran: foe.veteran, might: foe.might, traits: foe.traits });
		expect(again!.life).toBe(veteranPower(game.floor).life[foe.life > 8 ? "near" : "far"]);
	});
});

describe("losing to one", () => {
	test("makes it a rival with the name, the title, the traits and the strength it had", () => {
		let { foe, game } = meet(floorFrom(12), { crystals: 60 });
		game.carried = 4;
		let { floor } = game;
		let { life, might, veteran } = foe;
		let whole = life;
		let { rival } = lose(game, foe);
		expect(rival).toMatchObject({ name: veteran!.name, title: veteran!.title, rank: 1 });
		let [stays] = game.progress.rivals.waiting;
		expect(stays!.traits).toEqual(veteran!.traits);
		expect(game.progress.veterans.gone).toEqual([floor]);
		expect(game.progress.bestiary.wins).toEqual([{ who: stays!.id, times: 1 }]);

		game.travelTo(floor);
		expect(veteransIn(game.rooms)).toEqual([]);
		let again = game.rooms.flatMap(({ foes }) => foes).find((one) => one.rival === stays!.id);
		expect(again).toMatchObject({ life: whole, might, species: veteran!.species });
		expect(again!.traits ?? []).toEqual(veteran!.traits);
	});

	test("with nothing to take leaves it where it was, with one more win", () => {
		let { foe, game } = meet();
		lose(game, foe);
		expect(game.progress.rivals.waiting).toEqual([]);
		expect(game.progress.veterans).toEqual({ seen: [game.progress.deepest], gone: [] });
		expect(game.progress.bestiary.wins).toEqual([{ who: foe.veteran!.id, times: 1 }]);
	});

	test("again keeps its title and makes it stronger each time", () => {
		let powers = ([1, 2, 3] as const).map((rank) => veteranPower(70, rank));
		expect(powers[1]!.life.near).toBeGreaterThan(powers[0]!.life.near);
		expect(powers[2]!.might).toBeGreaterThan(powers[1]!.might);
		let { foe, game } = meet(floorFrom(12), { crystals: 60 });
		game.carried = 4;
		let { floor } = game;
		lose(game, foe);
		game.travelTo(floor);
		let room = game.rooms.find(({ foes }) => foes.some(({ rival }) => rival !== undefined))!;
		game.current = room.id;
		room.visited = true;
		lose(
			game,
			room.foes.find(({ rival }) => rival !== undefined)!,
		);
		expect(game.progress.rivals.waiting[0]).toMatchObject({ rank: 2, title: foe.veteran!.title });
	});
});

test("a save from before them reads with none seen or gone", async () => {
	let { veterans: _, ...progress } = readyProgress();
	let save = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress, trip: null };
	let read = await readSave(JSON.stringify(save));
	expect(isSuccess(read) && read.data.progress.veterans).toEqual({ seen: [], gone: [] });
});

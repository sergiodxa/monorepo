/**
 * The wanderer of the week met below: it has a room for itself on its day alone, a fight with it outlives
 * the day, and what it leaves is always worth the way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createFight } from "../../test/foes";
import { growthAt, readyProgress } from "../../test/game";

import type { Stirring } from "./economy/state";
import type { WandererSpecies } from "./foes/wanderers";
import type { Foe, FoeSpecies } from "./types";

import { BRACED, DAY, GEMS } from "./balance";
import { newEconomy } from "./economy/state";
import { Game, NO_CONTROLS } from "./engine";
import { isAwake } from "./foes";
import { isBoss } from "./foes/bosses";
import { isWanderer, WANDERERS } from "./foes/wanderers";
import { createGems } from "./items";
import { DEFAULT_LOOK } from "./look";
import { readSave, SAVE_VERSION } from "./save";

/** The floor of these tests. */
const FLOOR = 4;

/** The calendar with a wanderer on the floor of these tests on day 7. */
function weekOf(species: WandererSpecies = "bellringer"): Stirring {
	return {
		id: "wanderer-7",
		kind: "wanderer",
		floor: FLOOR,
		species,
		since: 7,
		isKnown: true,
		isPosted: false,
	};
}

/** A game whose character has just come down to the floor on a day, with some things stirring there. */
function goDownOn(day: number, stirrings: Stirring[] = [weekOf()], seed = 3): Game {
	let progress = { ...readyProgress(), day, deepest: 5, growth: growthAt(5) };
	let game = new Game(seed, { ...progress, economy: { ...newEconomy(), stirrings } });
	game.travelTo(FLOOR);
	return game;
}

/** Where the wanderers of a floor are, by the number of their room. */
function roomsWith(game: Game): number[] {
	return game.rooms
		.filter(({ foes }) => foes.some(({ species }) => isWanderer(species)))
		.map(({ id }) => id);
}

/** Lets some seconds pass. */
function wait(game: Game, seconds = 1 / 60): void {
	for (let i = 0; i < Math.round(seconds * 60); i++) game.step(NO_CONTROLS);
}

/** Plays through the hour a new day begins at. */
function dawn(game: Game): void {
	let { day } = game.progress;
	game.progress.time = DAY.begins - 0.0001;
	wait(game, 0.1);
	expect(game.progress.day).toBe(day + 1);
}

/** Puts the character in the room of the wanderer, with it awake or not. */
function face(game: Game, { awake }: { awake: boolean }) {
	game.current = roomsWith(game)[0]!;
	game.room.visited = true;
	let foe = game.room.foes[0]!;
	Object.assign(foe, { x: 160, y: 100 });
	Object.assign(game.hero, { x: 160, y: 160, wounds: -100 });
	if (awake) foe.action = { kind: "hunt", time: 0 };
	return foe;
}

/** Hits a foe with clean blows until it falls. */
function beat(game: Game): void {
	let foe = game.room.foes[0]!;
	for (let i = 0; i < 200 && game.room.foes.includes(foe); i++) {
		foe.armor.condition = 0;
		game.strikeFoe(foe, { power: 50, direction: { x: 0, y: 1 } });
	}
	expect(game.room.foes).not.toContain(foe);
}

describe("on its day", () => {
	test("a wanderer waits asleep and alone in one room, and the rest of the floor is as it would be", () => {
		for (let seed = 1; seed <= 12; seed++) {
			let game = goDownOn(7, [weekOf()], seed);
			let still = goDownOn(7, [], seed);
			let [room, ...others] = roomsWith(game);
			expect(others).toEqual([]);
			expect(room).toBeGreaterThan(0);
			expect(game.rooms[room!]!.foes).toHaveLength(1);
			expect(isAwake(game.rooms[room!]!.foes[0]!)).toBe(false);
			for (let [index, one] of game.rooms.entries()) {
				let same = still.rooms[index]!;
				expect(one.fixtures).toEqual(same.fixtures);
				let settled = ({ species }: Foe) => species !== "mimic";
				if (one.id !== room) expect(one.foes.filter(settled)).toEqual(same.foes.filter(settled));
			}
		}
	});

	test("it shares a floor with an outbreak, which keeps every other room", () => {
		let outbreak: Stirring = {
			...weekOf(),
			id: "outbreak-1",
			kind: "outbreak",
			species: "bat",
			since: 1,
		};
		let game = goDownOn(7, [outbreak, weekOf()]);
		let species = new Set<FoeSpecies>(
			game.rooms.flatMap(({ foes }) => foes.map((one) => one.species)),
		);
		expect(roomsWith(game)).toHaveLength(1);
		expect(species).toEqual(new Set(["bat", "bellringer"]));
	});

	test("it has no place on the floor the day before or the day after", () => {
		expect(roomsWith(goDownOn(6))).toEqual([]);
		expect(roomsWith(goDownOn(8))).toEqual([]);
	});

	test("it has the life of no boss to show", () => {
		for (let species of WANDERERS) expect(isBoss(species)).toBe(false);
	});
});

describe("the change of day", () => {
	test("brings it to a floor the character is already on, away from their room", () => {
		let game = goDownOn(6);
		dawn(game);
		expect(roomsWith(game)).toHaveLength(1);
		expect(roomsWith(game)).not.toContain(game.current);
	});

	test("takes one that sleeps, even in the same room", () => {
		let game = goDownOn(7);
		face(game, { awake: false });
		dawn(game);
		expect(roomsWith(game)).toEqual([]);
	});

	test("lets a fight go on, which still pays, and ends once the character leaves", () => {
		let game = goDownOn(7);
		face(game, { awake: true });
		dawn(game);
		expect(roomsWith(game)).toEqual([game.current]);
		expect(game.progress.economy.stirrings.filter(({ kind }) => kind === "wanderer")).toEqual([]);
		game.takeEvents();
		beat(game);
		expect(game.room.crystals.some(({ size }) => size === 3)).toBe(true);
	});
});

describe("beating one", () => {
	test.each(WANDERERS)(
		"%s always leaves a new, rare piece, a gem and the largest crystal",
		(species) => {
			for (let seed = 1; seed <= 12; seed++) {
				let game = goDownOn(7, [weekOf(species)], seed);
				face(game, { awake: true });
				let before = new Set(game.room.fixtures);
				beat(game);

				expect(game.room.crystals.some(({ size }) => size === 3)).toBe(true);
				let items = game.room.fixtures
					.filter((one) => !before.has(one) && one.kind === "loot")
					.flatMap(({ item }) => item ?? []);
				let left = items.flatMap((item) => ("rarity" in item ? [item.rarity] : []));
				expect(items.filter(({ type }) => type === "gem")).toEqual([
					createGems(GEMS.from.wanderer),
				]);
				expect(left.length).toBeGreaterThan(0);
				expect(left.some((rarity) => rarity !== "common" && rarity !== "uncommon")).toBe(true);
				expect(game.progress.economy.stirrings).toEqual([]);
			}
		},
	);

	test("takes it off the floor for the rest of the day", () => {
		let game = goDownOn(7);
		face(game, { awake: true });
		beat(game);
		game.travelTo(FLOOR);
		expect(roomsWith(game)).toEqual([]);
	});
});

test.each(WANDERERS)("%s braces itself against every blow until it rests", (species) => {
	let game = createFight([species], { awake: true });
	let foe = game.room.foes[0]!;
	/** The life one clean blow takes from it during an action. */
	let blow = (kind: "hunt" | "rest"): number => {
		let { life } = foe;
		foe.armor.condition = 0;
		foe.action = kind === "hunt" ? { kind, time: 0 } : { kind, time: 0, length: 1 };
		game.strikeFoe(foe, { power: 50, direction: { x: 0, y: 1 } });
		return life - foe.life;
	};

	expect(blow("hunt")).toBeCloseTo(BRACED);
	expect(foe.action.kind).toBe("hunt");
	expect(blow("rest")).toBeCloseTo(1);
});

test("a trip saved beside one goes on with it there", async () => {
	let game = goDownOn(7);
	let [room] = roomsWith(game);
	let { progress, seed } = game;
	let trip = game.describeTrip();
	let read = await readSave(
		JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip }),
	);
	if (!isSuccess(read)) throw read.error;
	let next = new Game(seed, read.data.progress, { trip: read.data.trip });
	expect(next.place).toBe("floor");
	expect(roomsWith(next)).toEqual([room]);
	expect(next.progress.economy.stirrings).toEqual([weekOf()]);
});

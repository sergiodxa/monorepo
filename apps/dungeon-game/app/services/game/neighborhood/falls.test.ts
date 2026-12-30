/**
 * After a fall a few people have something to say about it, about what beat the character when there is anything.
 * It is said once, waits for some days, never comes back soon, and gives nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { LastBlow } from "../last-blow";
import type { FoeSpecies, PersonId, Progress } from "../types";

import { startGame, readyProgress } from "../../../test/game";
import { inStreets, talkTo } from "../../../test/streets";
import { WOUNDS } from "../balance";
import { NO_CONTROLS } from "../engine";
import { trapBlow } from "../last-blow";
import { NATURES } from "../weaknesses";

import type { FallCause, FallWordId } from "./falls";

import { FALLS } from "./balance";
import { FALL_FOES, FALL_WORDS, fallWordOf, newsOfFall, rememberFall } from "./falls";

/** Has a foe or a trap beat the character on a floor, played until they wake up. */
function fallOn(floor: number, by: LastBlow, change: Partial<Progress> = {}): Game {
	let game = startGame(5, { ...readyProgress(), deepest: floor, ...change });
	game.travelTo(floor);
	game.room.foes = [];
	for (let i = 0; i < WOUNDS; i++) {
		game.hero.safe = 0;
		game.hero.armor.condition = 0;
		game.strikeHero({ power: 99, direction: { x: 1, y: 0 }, by });
	}
	expect(game.hero.action.kind).toBe("fallen");
	for (let i = 0; i < 60 * 4 && game.building !== "church"; i++) game.step(NO_CONTROLS);
	expect(game.building).toBe("church");
	return game;
}

/** The blow of a common foe of a kind. */
function blowBy(species: FoeSpecies): LastBlow {
	return { by: "foe", id: 99, species, strong: false, rare: false, isChampion: false };
}

/** Who has something to say. */
function tellersOf(words: ReadonlyArray<string>): PersonId[] {
	return words.map((id) => FALL_WORDS[id as FallWordId].who);
}

describe("who talks about a fall", () => {
	test("a few people, never everybody, some of them about what beat the character", () => {
		let { fall } = fallOn(3, trapBlow("spikes")).progress.neighborhood;
		expect(fall).toMatchObject({ day: 2, floor: 3 });
		let words = fall!.words;
		expect(words).toHaveLength(FALLS.tellers);
		expect(new Set(tellersOf(words)).size).toBe(FALLS.tellers);
		expect(words.some((id) => FALL_WORDS[id as FallWordId].about === "spikes")).toBe(true);
		expect(words.some((id) => FALL_WORDS[id as FallWordId].about === "any")).toBe(true);
	});

	test("nobody before the first fall", () => {
		let game = inStreets();
		expect(game.progress.neighborhood.fall).toBeNull();
		expect(talkTo(game, "neighbor-1")?.town?.kind).not.toBe("fall");
	});

	test.each<[LastBlow | null, FallCause[]]>([
		[trapBlow("spikes"), ["spikes"]],
		[trapBlow("arrows"), ["arrows"]],
		[trapBlow("mine"), ["trap"]],
		[blowBy("minotaur"), ["boss"]],
		[blowBy("archer"), ["skeletons", "bowmen", "undead"]],
		[blowBy("wolf"), ["wolves"]],
		[blowBy("slime"), ["slimes"]],
		[blowBy("goblin-king"), ["boss", "goblins"]],
		[null, []],
	])("the town hears what beat the character: %o", (lastBlow, causes) => {
		expect(newsOfFall({ floor: 4, lastBlow, nemesis: null }).causes).toEqual(causes);
	});

	test("whoever has a request keeps its sign, and says nothing of the fall", () => {
		for (let day = 1; day < 40; day++) {
			let progress = { ...inStreets().progress, day };
			progress.requests.asked = [
				{
					id: "one",
					from: "neighbor-4",
					tale: 2,
					floor: 3,
					goal: { kind: "find", thing: "lamp" },
					pay: 9,
				},
			];
			rememberFall(7, progress, { floor: 3, causes: ["spikes"] });
			expect(tellersOf(progress.neighborhood.fall!.words)).not.toContain("neighbor-4");
		}
	});
});

describe("what they say", () => {
	/** Somebody with something to say in the streets. */
	function waiting(words: FallWordId[] = ["berta-any", "tome-any"]): Game {
		let game = inStreets();
		game.progress.neighborhood.fall = { day: 6, floor: 4, words };
		return game;
	}

	test("is said once, takes the sign off them and gives nothing", () => {
		let game = waiting();
		let before = structuredClone(game.progress);
		let said = talkTo(game, "neighbor-5");
		expect(said?.town).toEqual({ kind: "fall", word: "berta-any", floor: 4 });
		expect(fallWordOf(game.progress, "neighbor-5")).toBeNull();
		expect(talkTo(game, "neighbor-5")?.town?.kind).not.toBe("fall");
		expect(fallWordOf(game.progress, "neighbor-1")?.word).toBe("tome-any");
		talkTo(game, "neighbor-1");
		expect(game.progress.neighborhood.fall).toBeNull();
		for (let kept of ["coins", "crystals", "belt", "bag", "pending", "economy"] as const) {
			expect(game.progress[kept]).toEqual(before[kept]);
		}
	});

	test("goes away by itself after some days", () => {
		let game = waiting();
		game.progress.day = 6 + FALLS.days - 1;
		expect(fallWordOf(game.progress, "neighbor-5")).not.toBeNull();
		game.progress.day++;
		expect(fallWordOf(game.progress, "neighbor-5")).toBeNull();
	});

	test("never comes back soon, however many falls in a row", () => {
		let { progress } = inStreets();
		let lately: string[] = [];
		for (let day = 1; day <= 60; day++) {
			progress.day = day;
			rememberFall(7, progress, { floor: 12, causes: ["wolves"] });
			let words = progress.neighborhood.fall?.words ?? [];
			for (let id of words) expect(lately).not.toContain(id);
			lately = [...lately, ...words].slice(-FALLS.lately);
		}
	});

	test("talks of a floor only where it fits", () => {
		let { progress } = inStreets();
		for (let day = 1; day <= 60; day++) {
			progress.day = day;
			progress.neighborhood.consoled = [];
			rememberFall(7, progress, { floor: 4, causes: [] });
			let words = progress.neighborhood.fall!.words;
			for (let id of ["ragnar-first", "tome-deep", "ulises-deep"]) expect(words).not.toContain(id);
		}
	});

	test("is true: what it tells to bring hurts every foe it is about", () => {
		for (let species of FALL_FOES.skeletons) expect(NATURES[species].weak).toBe("blunt");
		for (let species of FALL_FOES.wolves) expect(NATURES[species].weak).toBe("fire");
	});
});

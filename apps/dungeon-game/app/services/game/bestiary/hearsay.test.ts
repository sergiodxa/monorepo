/**
 * What the people of the town tell of the foes below, played through the engine: who tells something and
 * how often, that it is said once and then stays, and how a rumor ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { FoeSpecies, GameEvent, PersonId, Progress, Speech } from "../types";

import { createFight, run } from "../../../test/foes";
import { growthAt, readyProgress } from "../../../test/game";
import { Game, NO_CONTROLS } from "../engine";
import { DEFAULT_LOOK } from "../look";
import { nothing } from "../rivals/state";
import { readSave, SAVE_VERSION } from "../save";
import { hear } from "../world/story";

import type { Claim, Telling } from "./state";

import { BESTIARY } from "./balance";
import { isNeighbor, isSo, tellersOf, tellingOf } from "./hearsay";
import { homeOf, natureKnown, rarityOf } from "./lore";
import { meetSpecies, NEIGHBORS, pageOf } from "./state";

/** A playthrough on a day, for a character who has been down to a floor. */
function on(day: number, deepest: number): Progress {
	return { ...readyProgress(), day, deepest, growth: growthAt(12) };
}

/** The first day somebody of a kind has something to tell, with the playthrough on it. */
function dayWith(seed: number, isTeller: (person: PersonId) => boolean) {
	for (let day = 1; ; day++) {
		let progress = on(day, 8);
		let person = tellersOf(seed, progress).find(isTeller);
		if (person !== undefined) return { person, progress };
	}
}

/** A game in the streets, beside one person with nothing else to say. */
function beside(seed: number, progress: Progress, id: PersonId): Game {
	progress.economy.stirrings = [];
	for (let legend of ["legend-1", "legend-2", "legend-3"] as const) {
		progress.world = hear(progress.world, legend);
	}
	let game = new Game(seed, progress);
	progress.requests.asked = [];
	game.travelTo(0);
	game.travel = null;
	let at = { x: game.hero.x, y: game.hero.y + 30 };
	Object.assign(game.hero, at);
	let post = { x: at.x + 14, y: at.y };
	let still = { facing: "down", moving: false, walked: 0, talking: false, goal: null, pause: 9 };
	game.people = [{ id, ...post, post, ...still } as (typeof game.people)[number]];
	game.step(NO_CONTROLS);
	game.takeEvents();
	return game;
}

/** Talks once, all the way, and answers what was said and what happened. */
function talk(game: Game): { speech: Speech; kinds: GameEvent["kind"][] } {
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
	let speech = game.speech!;
	let kinds = game.takeEvents().map(({ kind }) => kind);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
	game.takeEvents();
	return { speech, kinds };
}

/** A rumor of a neighbor. */
function rumor(species: FoeSpecies, claim: Claim): Telling {
	return { species, by: "neighbor-1", day: 1, claim, standing: "rumor" };
}

/** A foe right in front of the character, who swings a sword at it until something ends. */
function swingAt(species: FoeSpecies, tellings: Telling[]) {
	let game = createFight([{ species, at: { x: 160, y: 146 } }], { awake: true });
	let [foe] = game.room.foes;
	foe!.armor.condition = 0;
	foe!.life = 50;
	game.progress.bestiary.told = tellings;
	let events: GameEvent[] = [];
	for (let step = 0; step < 240; step++) {
		Object.assign(foe!, { x: 160, y: 146, action: { kind: "hunt", time: 0 } });
		game.hero.wounds = 0;
		game.step({ ...NO_CONTROLS, right: step % 40 === 1 });
		events.push(...game.takeEvents().filter(({ kind }) => kind === "rumor-ended"));
	}
	return { game, events };
}

describe("who tells something", () => {
	test("some people on most days, never many, and adventurers are always right", () => {
		let days = 0;
		let heard = { right: 0, wrong: 0 };
		for (let seed = 1; seed <= 6; seed++) {
			let progress = on(1, 1);
			for (let day = 1; day <= 40; day++) {
				Object.assign(progress, { day, deepest: Math.ceil(day / 2) });
				let tellers = tellersOf(seed, progress);
				expect(tellers.length).toBeLessThanOrEqual(BESTIARY.told.tellers.length);
				expect(new Set(tellers).size).toBe(tellers.length);
				if (tellers.length > 0) days++;
				for (let person of tellers) {
					let telling = tellingOf(seed, progress, person);
					if (telling === null) continue;
					progress.bestiary.told.push(telling);
					let { claim, species, standing } = telling;
					expect(rarityOf(species)).toBe("common");
					let deepest = progress.deepest + BESTIARY.told.ahead;
					let home = homeOf(seed, { deepest, world: progress.world }, species);
					expect(home.length).toBeGreaterThan(0);
					let isRight =
						claim.kind === "floor"
							? home.some(({ from, to }) => from <= claim.floor && claim.floor <= to)
							: isSo(species, claim);
					if (claim.kind === "floor") expect(claim.floor).toBeLessThanOrEqual(home.at(-1)!.to);
					if (isNeighbor(person)) heard[isRight ? "right" : "wrong"]++;
					else expect(isRight).toBe(true);
					expect(standing).toBe(isNeighbor(person) ? "rumor" : "known");
				}
			}
		}
		expect(days / 240).toBeGreaterThan(0.6);
		let share = heard.wrong / (heard.right + heard.wrong);
		expect(share).toBeGreaterThan(0.2);
		expect(share).toBeLessThan(0.5);
	});

	test("talks alone never complete a page", () => {
		for (let seed = 1; seed <= 4; seed++) {
			let progress = on(1, 20);
			for (let day = 1; day <= 200; day++) {
				progress.day = day;
				for (let person of tellersOf(seed, progress)) {
					let telling = tellingOf(seed, progress, person);
					if (telling !== null) progress.bestiary.told.push(telling);
				}
			}
			for (let { species } of progress.bestiary.told) {
				let known = natureKnown(progress, species).filter(({ isKnown }) => isKnown);
				expect(known.length).toBeLessThanOrEqual(BESTIARY.told.most.facts);
				let rumors = progress.bestiary.told.filter(
					(one) => one.species === species && one.standing === "rumor",
				);
				expect(rumors.length).toBeLessThanOrEqual(BESTIARY.told.most.rumors);
			}
		}
	});
});

describe("hearing one", () => {
	test.each([
		["an adventurer", (id: PersonId) => !isNeighbor(id), "known"],
		["a neighbor", isNeighbor, "rumor"],
	] as const)("from %s is kept, and told as new only once", (_, isTeller, standing) => {
		let { person, progress } = dayWith(5, isTeller);
		let expected = tellingOf(5, progress, person);
		let game = beside(5, progress, person);
		let first = talk(game);
		while (first.speech.story !== undefined) first = talk(game);
		expect(first.speech.telling).toEqual(expected);
		expect(first.kinds).toEqual(["bestiary-told", "talked"]);
		expect(progress.bestiary.told).toEqual([{ ...expected, standing }]);

		let rest = Array.from({ length: 4 }, () => talk(game));
		expect(rest.map(({ speech }) => speech.telling !== undefined)).toEqual([
			false,
			false,
			false,
			true,
		]);
		expect(rest.at(-1)!.speech.telling).toEqual(expected);
		expect(rest.flatMap(({ kinds }) => kinds)).not.toContain("bestiary-told");
		expect(progress.bestiary.told).toHaveLength(1);
	});

	test("waits for the line about a rival to be over", () => {
		let { person, progress } = dayWith(5, isNeighbor);
		let isTeller = (id: PersonId) => id === `neighbor-${1 + (progress.day % NEIGHBORS.length)}`;
		while (!isTeller(person)) {
			progress.day++;
			person = tellersOf(5, progress).find(isTeller) ?? "noa";
		}
		let place = { floor: 3, room: 0, x: 0, y: 0, rank: 1 as const, traits: [], holds: nothing() };
		progress.rivals.waiting = [{ id: "rival-1", name: "Gromak", species: "wolf", ...place }];
		let game = beside(5, progress, person);
		expect(talk(game).speech).toMatchObject({ line: 0 });
		expect(progress.bestiary.told).toEqual([]);
		expect(talk(game).speech.telling).toBeDefined();
	});

	test("puts a kind never met in the bestiary with nothing beaten", () => {
		let progress = on(1, 8);
		progress.bestiary.told = [
			{
				...rumor("skeleton", { kind: "weak", damage: "blunt" }),
				by: "adventurer-2",
				standing: "known",
			},
		];
		expect(pageOf(progress.bestiary, "skeleton")).toBeNull();
		let known = natureKnown(progress, "skeleton").filter(({ isKnown }) => isKnown);
		expect(known).toMatchObject([{ verdict: "weak", damage: "blunt", by: "adventurer-2" }]);
	});
});

describe("a rumor", () => {
	test("is right once a hit shows it", () => {
		let { events, game } = swingAt("goblin", [rumor("goblin", { kind: "weak", damage: "slash" })]);
		expect(game.progress.bestiary.told[0]!.standing).toBe("right");
		expect(events).toHaveLength(1);
		expect(events[0]!.tellings).toMatchObject([{ by: "neighbor-1", standing: "right" }]);
	});

	test("is wrong once a hit with that damage does what any other would", () => {
		let { events, game } = swingAt("skeleton", [
			rumor("skeleton", { kind: "resists", damage: "slash" }),
			rumor("skeleton", { kind: "weak", damage: "slash" }),
			rumor("skeleton", { kind: "resists", damage: "ice" }),
			rumor("wolf", { kind: "resists", damage: "slash" }),
		]);
		let standings = game.progress.bestiary.told.map(({ standing }) => standing);
		expect(standings).toEqual(["wrong", "wrong", "rumor", "rumor"]);
		expect(events).toHaveLength(1);
	});

	test("that is so and only shows deeper stays one after a hit that proves nothing", () => {
		let { events, game } = swingAt("crab", [rumor("crab", { kind: "resists", damage: "slash" })]);
		expect(game.progress.bestiary.told[0]!.standing).toBe("rumor");
		expect(events).toEqual([]);
	});

	test("ends as enough of them fall to know better", () => {
		let game = createFight(["skeleton"], { awake: true });
		let { bestiary } = game.progress;
		meetSpecies(bestiary, "skeleton", 1).beaten = BESTIARY.learns.common.weak - 1;
		bestiary.told = [
			rumor("skeleton", { kind: "weak", damage: "fire" }),
			rumor("skeleton", { kind: "weak", damage: "blunt" }),
		];
		let [foe] = game.room.foes;
		Object.assign(foe!, { life: 0.01, burning: 3 });
		foe!.armor.condition = 0;
		run(game, 4);
		expect(bestiary.told.map(({ standing }) => standing)).toEqual(["wrong", "right"]);
	});

	test("about a floor is right when one is met there, and wrong once the floor was walked", () => {
		let game = createFight(["skeleton"], { floor: 2, awake: true });
		let { bestiary } = game.progress;
		bestiary.told = [
			rumor("skeleton", { kind: "floor", floor: 2 }),
			rumor("minotaur", { kind: "floor", floor: 2 }),
			rumor("minotaur", { kind: "floor", floor: 3 }),
		];
		let [room] = game.rooms;
		game.rooms.push({ ...room!, id: 1, foes: [], visited: false });
		game.step(NO_CONTROLS);
		expect(bestiary.told.map(({ standing }) => standing)).toEqual(["right", "rumor", "rumor"]);
		game.rooms[1]!.visited = true;
		game.step(NO_CONTROLS);
		expect(bestiary.told.map(({ standing }) => standing)).toEqual(["right", "wrong", "rumor"]);
	});
});

describe("saves", () => {
	/** Reads a save, which has to be a good one. */
	async function read(progress: Progress, change: (bestiary: Record<string, unknown>) => void) {
		let save = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress, trip: null };
		let stored = structuredClone(save);
		change(stored.progress.bestiary as unknown as Record<string, unknown>);
		let result = await readSave(JSON.stringify(stored));
		if (!isSuccess(result)) throw result.error;
		return result.data.progress.bestiary;
	}

	test("keep what was told, however it stands", async () => {
		let progress = on(4, 8);
		progress.bestiary.told = [
			rumor("goblin", { kind: "weak", damage: "fire" }),
			{ ...rumor("goblin", { kind: "immune", damage: "ice" }), standing: "wrong" },
			{ ...rumor("wolf", { kind: "floor", floor: 7 }), by: "adventurer-9", standing: "known" },
			{ ...rumor("bat", { kind: "resists", damage: "earth" }), standing: "right" },
		];
		expect(await read(progress, () => {})).toEqual(progress.bestiary);
	});

	test("one from before people told anything opens with nothing told", async () => {
		let bestiary = await read(on(4, 8), (stored) => delete stored.told);
		expect(bestiary.told).toEqual([]);
	});
});

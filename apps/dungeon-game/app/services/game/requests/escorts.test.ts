/**
 * Neighbors ask to be taken to a floor: near the deepest one reached, for more than anything else pays. They
 * wait by the entrance, pay once they are there and safe, and go home without paying when it ends early.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Progress } from "../types";

import { growthAt, readyProgress } from "../../../test/game";
import { WOUNDS } from "../balance";
import { KNEELING } from "../companions/balance";
import { escortedOf } from "../companions/escorts";
import { kneel } from "../companions/kneeling";
import { Game, NO_CONTROLS } from "../engine";
import { gateAt } from "../growth/prayer";
import { DEFAULT_LOOK } from "../look";
import { standingOn } from "../movement";
import { readSave, SAVE_VERSION } from "../save";
import { isInTheOpen, POSTS } from "../town";

import type { Request, TakenRequest } from "./state";

import { askToday, escortToday } from "./asking";
import { ESCORTS, REQUESTS } from "./balance";
import { arriveWithEscort, escortBelow, escortOf, loseEscort, WAITING_AT } from "./escorts";
import { TRAVELERS } from "./tales";

/** A playthrough on a day, for a character whom the Guild lets down to where they have been and a bit more. */
function on(day: number, deepest: number, change: Partial<Progress> = {}): Progress {
	let growth = growthAt(1 + Math.ceil((deepest + 2) / 5));
	return { ...readyProgress(), day, deepest, growth, ...change };
}

const ESCORT: Request = {
	id: "request-900",
	from: "neighbor-5",
	tale: 1,
	floor: 3,
	goal: { kind: "escort", who: "neighbor-5" },
	pay: 200,
};

/** A game in the streets where Berta was told yes. */
function promised(): Game {
	let game = new Game(7, on(5, 4));
	game.progress.requests.asked = [ESCORT];
	game.travelTo(0);
	let berta = game.people.find(({ id }) => id === ESCORT.from)!;
	game.people = [berta];
	Object.assign(game.hero, { x: berta.x + 14, y: berta.y });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	expect(game.encounter).toMatchObject({ kind: "request", isTaken: false });
	game.answerEncounter("accept");
	return game;
}

/** Where Berta stands in the streets. */
function berta(game: Game) {
	return game.people.find(({ id }) => id === ESCORT.from);
}

describe("who asks", () => {
	test("a neighbor who can leave, for a floor near the deepest one and more pay than any other", () => {
		let who = new Set<string>();
		let days = 0;
		for (let seed = 1; seed <= 60; seed++) {
			for (let day = 1; day <= 12; day++) {
				let progress = on(day, 3 + (seed % 60));
				askToday(seed, progress);
				let { asked } = progress.requests;
				expect(asked.length).toBeGreaterThan(0);
				expect(asked.length).toBeLessThanOrEqual(3);
				expect(new Set(asked.map(({ from }) => from)).size).toBe(asked.length);
				let [escort, ...more] = asked.filter(({ goal }) => goal.kind === "escort");
				expect(more).toEqual([]);
				if (escort === undefined) continue;
				days++;
				who.add(escort.from);
				expect(escort.floor).toBeGreaterThanOrEqual(progress.deepest);
				expect(escort.floor).toBeLessThanOrEqual(progress.deepest + ESCORTS.ahead);
				expect(gateAt(escort.floor, progress.growth, progress.deepest)).toBeNull();
				for (let other of asked) {
					if (other !== escort) expect(other.pay).toBeLessThan(escort.pay);
				}
			}
		}
		expect([...who].sort()).toEqual([...TRAVELERS]);
		expect(days).toBeGreaterThan(60);
	});

	test("nobody asks a new character, nor while somebody else is being taken", () => {
		for (let day = 1; day <= 60; day++) {
			expect(escortToday(3, on(day, ESCORTS.since - 1), TRAVELERS)).toBeNull();
			let progress = on(day, 6);
			progress.requests.taken = [{ ...ESCORT, spot: null, isDone: false }];
			expect(escortToday(3, progress, TRAVELERS)).toBeNull();
		}
	});
});

describe("before the trip", () => {
	test("they walk to the entrance and wait there, in plain sight", () => {
		let game = promised();
		let at = standingOn(WAITING_AT.column, WAITING_AT.row);
		expect(isInTheOpen(game.room, at)).toBe(true);
		expect(berta(game)!.post).toEqual(at);
		game.travelTo(0);
		expect(berta(game)).toMatchObject(at);
		for (let i = 0; i < 300; i++) game.step(NO_CONTROLS);
		expect(berta(game)).toBeDefined();
	});

	test("they go back to their corner when told it will not be done, at no cost", () => {
		let game = promised();
		let { reputation } = game.progress;
		game.encounter = {
			kind: "request",
			request: ESCORT,
			isTaken: true,
			isFull: false,
			guest: null,
		};
		game.answerEncounter("accept");
		let { column, row } = POSTS[ESCORT.from];
		expect(berta(game)!.post).toEqual(standingOn(column, row));
		expect(escortOf(game.progress)).toBeNull();
		expect(game.progress.reputation).toBe(reputation);
	});
});

describe("the trip", () => {
	test("they pay on their floor, once no foe is awake, and are back in their corner", () => {
		let game = promised();
		game.travelTo(2);
		expect(escortBelow(game.progress)).not.toBeNull();
		expect(arriveWithEscort(game)).toBe(false);
		game.travelTo(3);
		let foe = game.rooms.flatMap(({ foes }) => foes)[0]!;
		game.room.foes = [{ ...foe, action: { kind: "hunt", time: 0 } }];
		expect(arriveWithEscort(game)).toBe(false);
		game.room.foes = [];
		let { coins, reputation } = game.progress;
		expect(arriveWithEscort(game)).toBe(true);
		expect(game.encounter).toMatchObject({ kind: "met", request: { id: ESCORT.id } });
		expect(game.progress).toMatchObject({
			coins: coins + ESCORT.pay,
			reputation: reputation + REQUESTS.reputation,
			requests: { taken: [] },
		});
		expect(arriveWithEscort(game)).toBe(false);
		game.answerEncounter("close");
		game.travelTo(0);
		let { column, row } = POSTS[ESCORT.from];
		expect(berta(game)).toMatchObject(standingOn(column, row));
		expect(game.takeEvents().some(({ kind }) => kind === "request-failed")).toBe(false);
	});

	test("they arrive on their own as the game goes on, and say goodbye beside the character", () => {
		let game = promised();
		game.travelTo(2);
		expect(escortedOf(game)?.mate.who).toBe(ESCORT.from);
		game.travelTo(3);
		game.room.foes = [];
		for (let i = 0; i < 240 && game.encounter === null; i++) game.step(NO_CONTROLS);
		expect(game.encounter).toMatchObject({ kind: "met", request: { id: ESCORT.id } });
		expect(game.voices.now).toMatchObject({ who: ESCORT.from, moment: "arriving" });
		expect(escortedOf(game)).toBeNull();
		game.answerEncounter("close");
		for (let i = 0; i < 600; i++) game.step(NO_CONTROLS);
		expect(game.allies).toEqual([]);
	});

	test("somebody on their knees whom nobody helps goes home, and the request with them", () => {
		let game = promised();
		game.travelTo(2);
		game.room.foes = [];
		let ally = escortedOf(game)!;
		let { coins, reputation } = game.progress;
		kneel(game, ally);
		game.hero.x += 60;
		for (let i = 0; i < KNEELING.lasts * 60 + 5; i++) game.step(NO_CONTROLS);
		expect(game.allies).toEqual([]);
		expect(game.progress).toMatchObject({
			coins,
			reputation: reputation + ESCORTS.hurt,
			requests: { taken: [] },
		});
	});

	test("going back up ends it without pay, and only being hurt costs trust", () => {
		for (let end of ["returned", "hurt"] as const) {
			let game = promised();
			game.travelTo(2);
			let { coins, reputation } = game.progress;
			if (end === "hurt") loseEscort(game, end);
			game.travelTo(0);
			let lost = end === "hurt" ? ESCORTS.hurt : 0;
			expect(game.progress).toMatchObject({ coins, reputation: reputation + lost });
			expect(game.progress.requests.taken).toEqual([]);
			let failed = game.takeEvents().filter(({ kind }) => kind === "request-failed");
			expect(failed.map((event) => event.end)).toEqual([end]);
		}
	});

	test("falling ends it without pay", () => {
		let game = promised();
		game.travelTo(2);
		game.hero.wounds = WOUNDS - 1;
		game.progress.gear.body = null;
		game.strikeHero({ power: 50, direction: { x: 0, y: 1 } });
		expect(game.hero.action.kind).toBe("fallen");
		game.rescue();
		expect(game.building).toBe("church");
		expect(game.progress.requests.taken).toEqual([]);
		let failed = game.takeEvents().find(({ kind }) => kind === "request-failed");
		expect(failed?.end).toBe("fell");
	});
});

describe("a save", () => {
	/** The playthrough as a page reads it back. */
	async function reload(progress: Progress): Promise<Progress> {
		let save = { version: SAVE_VERSION, seed: 7, look: DEFAULT_LOOK, progress };
		let read = await readSave(JSON.stringify(save));
		if (isFailure(read)) throw read.error;
		return read.data.progress;
	}

	test("of a trip goes on with them, and without its trip has them at the entrance", async () => {
		let game = promised();
		game.travelTo(2);
		let trip = structuredClone(game.describeTrip()!);
		let progress = await reload(game.progress);
		expect(escortBelow(progress)?.from).toBe(ESCORT.from);
		let again = new Game(7, structuredClone(progress), { trip });
		expect(escortBelow(again.progress)).not.toBeNull();
		let without = new Game(7, structuredClone(progress));
		expect(escortBelow(without.progress)).toBeNull();
		expect(escortOf(without.progress)?.from).toBe(ESCORT.from);
	});

	test("from before anybody was taken along is read as it was", async () => {
		let progress = on(5, 4);
		let taken: TakenRequest = {
			...ESCORT,
			goal: { kind: "find", thing: "lamp" },
			spot: null,
			isDone: false,
		};
		progress.requests.taken = [taken];
		expect((await reload(progress)).requests.taken).toEqual([taken]);
		expect(escortOf(progress)).toBeNull();
	});
});

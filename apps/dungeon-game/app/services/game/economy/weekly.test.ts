/**
 * The calendar of the wanderers: one for one day of each week, told of the day before, on a floor the
 * character can go to that belongs to nobody else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { WANDERER_GROUPS, WANDERERS } from "../foes/wanderers";
import { hasBoss, isCity, isThreshold } from "../world/strata";

import type { Account, Stirring } from "./state";

import { newsFrom, sendLetters, whoKnows } from "./adventurers";
import { WANDERING } from "./balance";
import { stirToday } from "./outbreaks";
import { ADVENTURERS } from "./state";
import { accountWith } from "./test-accounts";
import {
	defeatWanderer,
	floorsFor,
	wandererOfWeek,
	wandererOn,
	wandererTold,
	wanderToday,
} from "./weekly";

const SEED = 5;

/** Something else that stirs on a floor. */
function stirringOn(floor: number, kind: "outbreak" | "rare" = "outbreak"): Stirring {
	return {
		id: `${kind}-${floor}`,
		kind,
		floor,
		species: "bat",
		since: 1,
		isKnown: true,
		isPosted: false,
	};
}

/** The account on the morning of a day, with what stirs after it. */
function wake(account: Account, day: number): Account {
	let { stirrings } = wanderToday({ ...account, day }, SEED);
	return { ...account, day, economy: { ...account.economy, stirrings } };
}

/** The account on the morning of a day that follows all the ones before it. */
function wakeOn(day: number, change: Parameters<typeof accountWith>[0] = {}): Account {
	let account = accountWith({ day: 0, ...change });
	for (let morning = 1; morning <= day; morning++) account = wake(account, morning);
	return account;
}

describe("the turns", () => {
	test("go through every wanderer before one comes back", () => {
		for (let seed = 1; seed <= 20; seed++) {
			let weeks = Array.from({ length: WANDERERS.length * 2 }, (_, index) =>
				wandererOfWeek(seed, index + 1),
			);
			expect(new Set(weeks.slice(0, WANDERERS.length))).toEqual(new Set(WANDERERS));
			expect(weeks.slice(WANDERERS.length)).toEqual(weeks.slice(0, WANDERERS.length));
		}
	});

	test("have an order of each playthrough", () => {
		let first = Array.from({ length: 30 }, (_, seed) => wandererOfWeek(seed, 1));
		let fourth = Array.from({ length: 60 }, (_, seed) => wandererOfWeek(seed, 4));
		expect(new Set(first)).toEqual(new Set(WANDERER_GROUPS[0]));
		expect(new Set(fourth)).toEqual(new Set(WANDERER_GROUPS[1]));
	});

	/** The first three turns of some playthroughs, as they were when there were only three wanderers. */
	const BEFORE = {
		1: ["lantern-moth", "quarry-ram", "bellringer"],
		5: ["lantern-moth", "bellringer", "quarry-ram"],
		42: ["lantern-moth", "bellringer", "quarry-ram"],
		777: ["bellringer", "lantern-moth", "quarry-ram"],
		123456: ["bellringer", "quarry-ram", "lantern-moth"],
	};

	test("of a playthrough from before the last five stay as they were, and the new ones follow", () => {
		for (let [seed, turns] of Object.entries(BEFORE)) {
			let weeks = Array.from({ length: 8 }, (_, index) => wandererOfWeek(Number(seed), index + 1));
			expect(weeks.slice(0, 3)).toEqual(turns);
			expect(new Set(weeks.slice(3))).toEqual(new Set(WANDERER_GROUPS[1]));
		}
	});
});

describe("the floors", () => {
	test("are always near, already reached, and never a city, a boss's or the last of the story", () => {
		for (let deepest = 1; deepest <= 120; deepest++) {
			let floors = floorsFor(deepest, []);
			expect(floors.length, `${deepest}`).toBeGreaterThan(0);
			for (let floor of floors) {
				expect(floor).toBeGreaterThanOrEqual(deepest - WANDERING.above);
				expect(floor).toBeLessThanOrEqual(deepest);
				expect(isCity(floor) || hasBoss(floor) || isThreshold(floor), `${floor}`).toBe(false);
			}
		}
	});

	test("are the quiet ones, and any of them once something stirs on all", () => {
		expect(floorsFor(5, [stirringOn(4), stirringOn(5, "rare")])).toEqual([3]);
		let all = [3, 4, 5].map((floor) => stirringOn(floor));
		expect(floorsFor(5, all)).toEqual([3, 4, 5]);
	});
});

describe("the days", () => {
	test("bring nobody before the eve of the first one", () => {
		for (let day = 0; day < WANDERING.every - 1; day++) {
			expect(wandererTold(wakeOn(day).economy)).toBeNull();
		}
	});

	test("tell of it on the eve, put it on its floor for one day, and take it away", () => {
		let eve = wakeOn(6);
		let told = wandererTold(eve.economy)!;
		expect(told).toMatchObject({ kind: "wanderer", since: 7, isKnown: false });
		expect(wandererOn(eve, told.floor)).toBeNull();

		let today = wake(eve, 7);
		expect(wandererOn(today, told.floor)).toBe(told.species);
		expect(wandererOn(today, told.floor + 1)).toBeNull();
		expect(wandererTold(wake(today, 8).economy)).toBeNull();
	});

	test("bring one every week, and nobody to a character who has not gone down", () => {
		let days = Array.from({ length: 60 }, (_, index) => index + 1);
		let there = days.filter((day) => {
			let one = wandererTold(wakeOn(day).economy);
			return one?.since === day;
		});
		expect(there).toEqual([7, 14, 21, 28, 35, 42, 49, 56]);
		for (let day of days) {
			expect(wandererTold(wakeOn(day, { deepest: 0 }).economy)).toBeNull();
		}
	});

	test("leave the calendar without the one that fell, until the next week", () => {
		let today = wakeOn(7);
		let { species } = wandererTold(today.economy)!;
		let after = { ...today, economy: defeatWanderer(today.economy, species as "bellringer") };
		expect(wandererTold(after.economy)).toBeNull();
		expect(wandererTold(wake(after, 8).economy)).toBeNull();
	});
});

test("an outbreak and a rare foe begin away from the floor of the wanderer", () => {
	let account = accountWith({ day: 0, deepest: 9 });
	let { stirrings } = account.economy;
	let shared = 0;
	for (let day = 1; day <= 700; day++) {
		let today = stirToday(
			{ ...account, day, economy: { ...account.economy, stirrings } },
			{ seed: SEED, speciesAt: () => ["skeleton", "bat"] },
		);
		stirrings = today.stirrings;
		let one = stirrings.find(({ kind }) => kind === "wanderer");
		let late = today.begun.filter(({ kind }) => kind !== "wanderer");
		if (one !== undefined) shared += late.filter(({ floor }) => floor === one.floor).length;
	}
	expect(shared).toBe(0);
});

describe("the word of it", () => {
	test("comes from every adventurer, while the rest of the news is each one's own", () => {
		let eve = wakeOn(6);
		let bats = stirringOn(4);
		let economy = {
			...eve.economy,
			stirrings: [...eve.economy.stirrings, { ...bats, isKnown: false }],
		};
		for (let adventurer of ADVENTURERS) {
			let kinds = newsFrom(economy, adventurer).map(({ kind }) => kind);
			expect(kinds).toContain("wanderer");
			expect(kinds.includes("outbreak")).toBe(whoKnows(4) === adventurer);
		}
	});

	test("comes in a letter to whoever the town thinks well of", () => {
		let lettersOf = (reputation: number) => {
			let eve = wakeOn(6, { reputation });
			let sent = sendLetters(eve, eve.economy.stirrings);
			return sent.letters.map(({ about }) => about);
		};
		expect(lettersOf(100)).toContain("wanderer");
		expect(lettersOf(10)).toEqual([]);
	});
});

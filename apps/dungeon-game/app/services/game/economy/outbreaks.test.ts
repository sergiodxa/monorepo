/**
 * What stirs in the dungeon comes from a stream of its own, keeps the promise of a rare foe somebody saw,
 * and reaches the character through adventurers, letters and the Guild.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { FoeSpecies, Job } from "../types";

import { hasBoss, isCity } from "../world/strata";

import type { Account, Stirring } from "./state";

import { favorToday, hear, newsFrom, readLetter, sendLetters, whoKnows } from "./adventurers";
import { tripEarnings } from "./expedition";
import {
	containmentJobs,
	containOutbreak,
	defeatRare,
	outbreakGroup,
	outbreakOfJob,
	outbreakOn,
	rareOn,
	stirToday,
	takeContainment,
} from "./outbreaks";
import { newEconomy } from "./state";
import { accountWith, done, reasonOf } from "./test-accounts";

/** The species of every floor of these tests. */
function speciesAt(): FoeSpecies[] {
	return ["skeleton", "bat"];
}

/** An outbreak of bats on floor 4. */
const OUTBREAK: Stirring = {
	id: "outbreak-9",
	kind: "outbreak",
	floor: 4,
	species: "bat",
	since: 9,
	isKnown: false,
	isPosted: false,
};

/** A rare bat on floor 4. */
const RARE: Stirring = { ...OUTBREAK, id: "rare-9", kind: "rare" };

/** Passes some days of a playthrough, and answers what stirred on each. */
function passDays(
	account: Account,
	days: number,
	options: { unrest?: number; isAnywhere?: boolean; job?: Pick<Job, "id" | "due"> } = {},
) {
	let { stirrings } = account.economy;
	let all: { day: number; stirrings: Stirring[]; begun: Stirring[] }[] = [];
	for (let i = 0; i < days; i++) {
		let day = account.day + i + 1;
		let today = stirToday(
			{ ...account, day, economy: { ...account.economy, stirrings } },
			{ seed: 5, speciesAt, ...options },
		);
		stirrings = today.stirrings;
		all.push({ day, ...today });
	}
	return all;
}

describe("outbreaks", () => {
	test("come every few days near the deepest floor, never in a city or before its boss", () => {
		let days = passDays(accountWith({ day: 0, deepest: 16 }), 600);
		let begun = days.flatMap((day) => day.begun);
		let outbreaks = begun.filter(({ kind }) => kind === "outbreak").length;
		expect(outbreaks).toBeGreaterThan(60);
		expect(outbreaks).toBeLessThan(150);
		for (let { floor } of begun) {
			expect(floor).toBeGreaterThanOrEqual(11);
			expect(floor).toBeLessThanOrEqual(17);
			expect(isCity(floor) || hasBoss(floor)).toBe(false);
		}
		for (let { stirrings } of days) {
			expect(stirrings.filter(({ kind }) => kind === "outbreak").length).toBeLessThanOrEqual(2);
			let places = stirrings.map(({ floor, kind }) => `${kind}-${floor}`);
			expect(new Set(places).size).toBe(places.length);
		}
	});

	test("last a different time each, and nothing saved tells it", () => {
		let days = passDays(accountWith({ day: 0 }), 400);
		let ids = days.flatMap(({ begun }) => begun).filter(({ kind }) => kind === "outbreak");
		let lasted = ids
			.filter(({ since }) => since < 360)
			.map(
				({ id }) => days.filter(({ stirrings }) => stirrings.some((one) => one.id === id)).length,
			);
		expect(Math.min(...lasted)).toBeGreaterThanOrEqual(2);
		expect(new Set(lasted).size).toBeGreaterThan(3);
		expect(Object.keys(OUTBREAK)).toEqual(expect.not.arrayContaining(["until", "ends"]));
	});

	test("last through the last day of the job accepted against them, and end by chance after it", () => {
		let ids = Array.from({ length: 40 }, (_, index) => `outbreak-${index}`);
		let lastDays = (job?: (id: string) => Pick<Job, "id" | "due">) =>
			ids.map((id) => {
				let account = accountWith({ day: 9, economy: { stirrings: [{ ...OUTBREAK, id }] } });
				let days = passDays(account, 60, { job: job?.(id) });
				let there = days.filter(({ stirrings }) => stirrings.some((one) => one.id === id));
				return there.at(-1)?.day ?? 9;
			});
		let held = lastDays((id) => ({ id: `contain-${id}`, due: 16 }));
		expect(Math.min(...held)).toBeGreaterThanOrEqual(16);
		expect(Math.max(...held)).toBeLessThan(69);
		expect(new Set(held).size).toBeGreaterThan(3);
		expect(Math.min(...lastDays())).toBeLessThan(16);
		expect(lastDays(() => ({ id: "4-1", due: 16 }))).toEqual(lastDays());
	});

	test("wait for the first days and for the character to have gone down", () => {
		expect(passDays(accountWith({ day: 0 }), 2).flatMap(({ begun }) => begun)).toEqual([]);
		expect(passDays(accountWith({ deepest: 0 }), 100).flatMap(({ begun }) => begun)).toEqual([]);
	});

	test("the same seed and days always give the same ones", () => {
		expect(passDays(accountWith(), 50)).toEqual(passDays(accountWith(), 50));
	});

	test("come more often, and anywhere, once the door is open", () => {
		let account = accountWith({ day: 0, deepest: 75 });
		let count = (days: ReturnType<typeof passDays>) =>
			days.flatMap(({ begun }) => begun).filter(({ kind }) => kind === "outbreak");
		let open = count(passDays(account, 300, { unrest: 2, isAnywhere: true }));
		expect(open.length).toBeGreaterThan(count(passDays(account, 300)).length);
		expect(Math.min(...open.map(({ floor }) => floor))).toBeLessThan(20);
	});

	test("fill a room with more of one species, and leave an empty one empty", () => {
		expect(outbreakGroup("bat", 2)).toEqual(["bat", "bat", "bat", "bat"]);
		expect(outbreakGroup("bat", 5)).toHaveLength(6);
		expect(outbreakGroup("bat", 8)).toHaveLength(6);
		expect(outbreakGroup("spider", 3)).toHaveLength(4);
		expect(outbreakGroup("treant", 1)).toHaveLength(2);
		expect(outbreakGroup("treant", 4)).toHaveLength(2);
		expect(outbreakGroup("bat", 0)).toEqual([]);
	});

	test("end when their floor is cleared, and only that one", () => {
		let economy = { ...newEconomy(), stirrings: [OUTBREAK, RARE] };
		expect(outbreakOn(economy, 4)).toBe(OUTBREAK);
		expect(containOutbreak(economy, 3).stirrings).toHaveLength(2);
		expect(containOutbreak(economy, 4).stirrings).toEqual([RARE]);
	});
});

describe("a rare foe", () => {
	test("somebody reported waits until it falls", () => {
		let known = accountWith({ economy: { stirrings: [{ ...RARE, isKnown: true }] } });
		expect(
			passDays(known, 200).every(({ stirrings }) => stirrings.some(({ id }) => id === "rare-9")),
		).toBe(true);
		let unknown = accountWith({ economy: { stirrings: [RARE] } });
		expect(
			passDays(unknown, 200)
				.at(-1)!
				.stirrings.some(({ id }) => id === "rare-9"),
		).toBe(false);
	});

	test("is gone once one of its species falls on its floor", () => {
		let economy = { ...newEconomy(), stirrings: [RARE] };
		expect(rareOn(economy, 4)).toBe(RARE);
		expect(defeatRare(economy, 4, "skeleton")).toBe(economy);
		expect(defeatRare(economy, 3, "bat")).toBe(economy);
		expect(defeatRare(economy, 4, "bat").stirrings).toEqual([]);
	});
});

describe("the other adventurers", () => {
	test("know every floor between them, and tell what is new first", () => {
		expect(new Set([1, 2, 3, 4].map((floor) => whoKnows(floor))).size).toBe(3);
		let economy = { ...newEconomy(), stirrings: [{ ...RARE, isKnown: true }, OUTBREAK] };
		expect(newsFrom(economy, whoKnows(4)).map(({ id }) => id)).toEqual(["outbreak-9", "rare-9"]);
		expect(newsFrom(economy, whoKnows(5))).toEqual([]);
		expect(hear(economy, "outbreak-9").stirrings.every(({ isKnown }) => isKnown)).toBe(true);
	});

	test("write only to someone with a good name", () => {
		let account = accountWith({ economy: { stirrings: [RARE] } });
		expect(sendLetters(account, [RARE]).letters).toEqual([]);
		let { account: next, letters } = sendLetters({ ...account, reputation: 60 }, [RARE]);
		expect(letters).toMatchObject([{ from: whoKnows(4), about: "rare", floor: 4, isRead: false }]);
		expect(next.economy.stirrings[0]!.isKnown).toBe(true);
		expect(done(readLetter(next, letters[0]!.id)).account.economy.letters[0]!.isRead).toBe(true);
		expect(reasonOf(readLetter(next, "other"))).toBe("nothing");
	});

	test("the oldest letters make room for new ones", () => {
		let account = accountWith({ reputation: 60 });
		for (let day = 1; day <= 20; day++) {
			account = sendLetters({ ...account, day }, [{ ...RARE, id: `rare-${day}` }]).account;
		}
		expect(account.economy.letters).toHaveLength(12);
		expect(account.economy.letters[0]!.day).toBe(20);
	});

	test("ask for a mission now and then, once they trust the character", () => {
		let days = Array.from({ length: 200 }, (_, day) => day + 1);
		let favors = (reputation: number) =>
			days.map((day) => favorToday({ seed: 5, speciesAt }, accountWith({ day, reputation })));
		expect(favors(59).every((favor) => favor === null)).toBe(true);
		let asked = favors(60).filter((favor) => favor !== null);
		expect(asked.length).toBeGreaterThan(30);
		expect(asked.length).toBeLessThan(90);
		expect(asked[0]!.job.pay / tripEarnings(5)).toBeCloseTo(0.35, 1);
	});
});

describe("the Guild", () => {
	test("posts one job against each outbreak on a floor the character knows", () => {
		let deeper = { ...OUTBREAK, id: "outbreak-8", floor: 6 };
		let account = accountWith({ economy: { stirrings: [OUTBREAK, RARE, deeper] } });
		let [job, ...others] = containmentJobs(account);
		expect(others).toEqual([]);
		expect(job).toMatchObject({ goal: { kind: "hunt", species: "bat", count: 10 }, due: 13 });
		expect(outbreakOfJob(account.economy, job!)).toBe(OUTBREAK);
		let economy = takeContainment(account.economy, job!);
		expect(containmentJobs({ ...account, economy })).toEqual([]);
		expect(outbreakOn(economy, 4)).toMatchObject({ isKnown: true, isPosted: true });
		expect(takeContainment(account.economy, { id: "4-1" }).stirrings).toEqual(
			account.economy.stirrings,
		);
	});
});

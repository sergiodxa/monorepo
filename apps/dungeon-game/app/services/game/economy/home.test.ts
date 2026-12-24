/**
 * Homes are bought in order, with or without the bank, and each one gives more than the one before. A rest
 * and a blessing last one trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { HOMES } from "./balance";
import { tripEarnings } from "./expedition";
import {
	blessingEffects,
	blessingsToday,
	buyHome,
	chestSlots,
	endTrip,
	hasYard,
	homePrice,
	nextHome,
	rest,
	restBonus,
	takeBlessing,
} from "./home";
import { BLESSINGS, HOME_STAGES, newEconomy } from "./state";
import { accountWith, done, reasonOf } from "./test-accounts";

describe("moving", () => {
	test.each([
		["cottage", 10, 5],
		["house", 25, 15],
		["large-house", 50, 30],
		["mansion", 100, 60],
	] as const)("a %s costs about %i expeditions to floor %i", (stage, count, floor) => {
		expect(homePrice(stage) / tripEarnings(floor) / count).toBeCloseTo(1, 1);
	});

	test("goes one home at a time, paid with coins and savings", () => {
		let account = accountWith({ coins: 5000, economy: { savings: 3000 } });
		let { account: next, coins } = done(buyHome(account));
		expect(coins).toBe(7000);
		expect(next).toMatchObject({ coins: 0, economy: { home: "cottage", savings: 1000 } });
		expect(nextHome(next.economy)).toBe("house");
		expect(reasonOf(buyHome(next))).toBe("no-coins");
		expect(reasonOf(buyHome(accountWith({ economy: { home: "mansion" } })))).toBe("owned");
	});

	test("takes half from the bank, and nothing when the rest cannot be paid", () => {
		let { account } = done(buyHome(accountWith({ coins: 3500 }), 3500));
		expect(account).toMatchObject({ coins: 0, economy: { home: "cottage" } });
		expect(account.economy.loans).toMatchObject([{ purpose: { kind: "home" }, owed: 4200 }]);
		expect(reasonOf(buyHome(accountWith({ coins: 3499 }), 3500))).toBe("no-coins");
		expect(reasonOf(buyHome(accountWith({ coins: 3499 }), 3501))).toBe("limit");
	});

	test("every home gives more than the one before", () => {
		for (let index = 1; index < HOME_STAGES.length; index++) {
			let [from, to] = [HOMES[HOME_STAGES[index - 1]!], HOMES[HOME_STAGES[index]!]];
			for (let gift of ["price", "chest", "rest", "blessings", "strength"] as const) {
				expect(to[gift]).toBeGreaterThan(from[gift]);
			}
		}
		expect(chestSlots(newEconomy())).toBe(24);
		expect([hasYard(newEconomy()), hasYard({ ...newEconomy(), home: "cottage" })]).toEqual([
			false,
			true,
		]);
	});
});

describe("before a trip", () => {
	test("a night in a better bed gives stamina and mana until the trip ends", () => {
		let economy = { ...newEconomy(), home: "house" as const };
		expect(restBonus(economy)).toEqual({ stamina: 1, mana: 1, minutes: 0 });
		expect(restBonus(rest(economy))).toEqual({ stamina: 1.15, mana: 1.15, minutes: 5 });
		expect(restBonus(endTrip(rest(economy))).stamina).toBe(1);
		expect(restBonus(rest(newEconomy())).stamina).toBe(1);
	});

	test("the statue offers the same blessings all day, and more in a better home", () => {
		let room = accountWith();
		let mansion = accountWith({ economy: { home: "mansion" } });
		expect(blessingsToday(7, room)).toHaveLength(1);
		expect(blessingsToday(7, room)).toEqual(blessingsToday(7, room));
		expect(new Set(blessingsToday(7, mansion))).toEqual(new Set(BLESSINGS));
		let days = [1, 2, 3, 4, 5, 6, 7, 8].map((day) => blessingsToday(7, { ...room, day })[0]);
		expect(new Set(days).size).toBeGreaterThan(1);
	});

	test("one blessing waits for the next trip, and is spent with it", () => {
		let account = accountWith();
		let [offered] = blessingsToday(7, account);
		let other = BLESSINGS.find((one) => one !== offered)!;
		expect(reasonOf(takeBlessing(account, 7, other))).toBe("nothing");
		let { economy } = done(takeBlessing(account, 7, offered!)).account;
		expect(economy.blessing).toBe(offered);
		expect(reasonOf(takeBlessing({ ...account, economy }, 7, offered!))).toBe("busy");
		expect(endTrip(economy).blessing).toBe(null);
	});

	test("each blessing changes one thing, for the better", () => {
		let plain = { stamina: 1, mana: 1, power: 1, wear: 1, experience: 1 };
		expect(blessingEffects(newEconomy(), null)).toEqual(plain);
		for (let blessing of BLESSINGS) {
			let effects = blessingEffects(newEconomy(), blessing);
			let changed = Object.values(effects).filter((value) => value !== 1);
			expect(changed).toEqual([blessing === "ward" ? 0.95 : 1.05]);
		}
	});
});

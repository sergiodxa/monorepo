/**
 * A rescue is always paid somehow, and a paid trip only with enough coins. Both cost what the floor is worth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { tripEarnings } from "./expedition";
import { accountWith, done, reasonOf } from "./test-accounts";
import {
	payRescue,
	payTransport,
	payTripHome,
	rescueFee,
	transportPrice,
	tripHomePrice,
} from "./travel";

describe("the rescue", () => {
	test("costs half an expedition to the floor of the fall, whatever the reputation", () => {
		expect(rescueFee(5) / tripEarnings(5)).toBeCloseTo(0.5, 1);
		let paid = payRescue(accountWith({ coins: 100, economy: { savings: 900 } }), 5);
		expect([paid.coins, paid.owed]).toEqual([rescueFee(5), 0]);
		expect(paid.account).toMatchObject({ coins: 0, economy: { savings: 1000 - rescueFee(5) } });
	});

	test("becomes debt for what is missing", () => {
		let { account, coins, owed } = payRescue(accountWith({ coins: 100 }), 5);
		expect([coins, owed]).toEqual([100, rescueFee(5) - 100]);
		expect(account).toMatchObject({ coins: 0, economy: { guildDebt: owed } });
	});

	test("the debt stops growing for someone who falls again and again", () => {
		let account = accountWith();
		for (let i = 0; i < 20; i++) account = payRescue(account, 5).account;
		expect(account.economy.guildDebt / tripEarnings(5)).toBeCloseTo(1.5, 1);
		let shallow = payRescue(account, 1);
		expect(shallow.account.economy.guildDebt).toBe(account.economy.guildDebt);
	});
});

describe("paid trips", () => {
	test("home cost 0.3 expeditions for a neutral reputation, and less for a better one", () => {
		let account = accountWith({ coins: 5000 });
		let price = tripHomePrice(account, 10);
		expect(price / tripEarnings(10)).toBeCloseTo(0.3, 1);
		expect(done(payTripHome(account, 10)).account.coins).toBe(5000 - price);
		expect(tripHomePrice({ ...account, reputation: 90 }, 10)).toBeLessThan(price);
		expect(reasonOf(payTripHome(accountWith({ coins: price - 1 }), 10))).toBe("no-coins");
	});

	test("down reach only the floor cities visited", () => {
		let account = accountWith({ economy: { savings: 9000 } });
		expect(reasonOf(payTransport(account, 30, [15]))).toBe("unvisited");
		expect(done(payTransport(account, 15, [15])).coins).toBe(transportPrice(account, 15));
		expect(reasonOf(payTransport(accountWith(), 15, [15]))).toBe("no-coins");
	});
});

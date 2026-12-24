/**
 * The bank keeps, buys and lends, and collects each week. Being behind costs a name in the town and half of
 * the crystals, and never the home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Item } from "../types";

import { createPart } from "../items";
import { worthOf } from "../prices";

import type { Account, Loan } from "./state";

import {
	borrowForItem,
	collectPayments,
	deposit,
	equipmentLimit,
	homeLimit,
	isBehind,
	lend,
	loanTerms,
	payGuildDebt,
	payLoan,
	receiveForCrystals,
	sellToBank,
	withdraw,
} from "./bank";
import { expeditions, tripEarnings } from "./expedition";
import { accountWith, done, reasonOf } from "./test-accounts";

/** The morning of a character at home who still has everything. */
const AT_HOME = { isInTown: true, owns: () => true };

/** A loan for a sword, with its first payment on day 10. */
const LOAN: Loan = {
	purpose: { kind: "equipment", item: "sword-1" },
	owed: 400,
	installment: 100,
	next: 10,
	late: 0,
	missed: 0,
};

/** Passes the payment days of some weeks with nothing to pay with. */
function miss(account: Account, weeks: number, owns = true) {
	return collectPayments(
		{ ...account, day: account.day + 7 * (weeks - 1) },
		{
			isInTown: true,
			owns: () => owns,
		},
	);
}

describe("savings", () => {
	test("go in and out whole, and leave the playthrough given as it was", () => {
		let before = accountWith({ coins: 100 });
		let saved = done(deposit(before, 60.9)).account;
		expect([saved.coins, saved.economy.savings]).toEqual([40, 60]);
		let back = done(withdraw(saved, 60)).account;
		expect([back.coins, back.economy.savings]).toEqual([100, 0]);
		expect(before).toEqual(accountWith({ coins: 100 }));
	});

	test.each([0, -5, NaN])("refuse %d coins", (coins) => {
		let account = accountWith({ coins: 10, economy: { savings: 10 } });
		expect(reasonOf(deposit(account, coins))).toBe("nothing");
		expect(reasonOf(withdraw(account, coins))).toBe("nothing");
	});

	test("lose the fee of a safe zone on each way, and nothing in a city", () => {
		let account = accountWith({ coins: 100 });
		expect(done(deposit(account, 100, "city")).account.economy.savings).toBe(100);
		let saved = done(deposit(account, 100, "zone")).account;
		expect([saved.coins, saved.economy.savings]).toEqual([0, 90]);
		let back = done(withdraw(saved, 90, "zone")).account;
		expect([back.coins, back.economy.savings]).toEqual([81, 0]);
		expect(done(withdraw(saved, 90)).account.coins).toBe(90);
	});

	test("refuse a coin the fee would take whole", () => {
		let account = accountWith({ coins: 10, economy: { savings: 10 } });
		expect(reasonOf(deposit(account, 1, "zone"))).toBe("nothing");
		expect(reasonOf(withdraw(account, 1, "zone"))).toBe("nothing");
	});

	test("refuse more than there is", () => {
		expect(reasonOf(deposit(accountWith({ coins: 5 }), 6))).toBe("no-coins");
		expect(reasonOf(withdraw(accountWith({ coins: 5 }), 1))).toBe("no-coins");
	});
});

describe("buying items", () => {
	test("pays 20% of what anything is worth, parts too", () => {
		let hides = createPart("hide", 10);
		let paid = Math.floor(worthOf(hides) * 0.2);
		expect(done(sellToBank(accountWith(), hides))).toMatchObject({ coins: paid });
	});

	test("a worn piece is worth less, and nobody pays for a gift", () => {
		let sword: Item = {
			type: "weapon",
			weapon: "long-sword",
			id: "a",
			rarity: "common",
			level: 1,
			properties: [],
			unique: null,
			material: "steel",
			condition: 1,
		};
		expect(worthOf({ ...sword, condition: 0.5 })).toBeCloseTo(worthOf(sword) / 2);
		expect(reasonOf(sellToBank(accountWith(), { ...sword, isGift: true }))).toBe("nothing");
	});
});

describe("loans", () => {
	test("reach five expeditions for equipment and half of a home, and more with a good name", () => {
		let neutral = accountWith({ deepest: 15 });
		expect(equipmentLimit(neutral)).toBe(expeditions(5, 15));
		expect(homeLimit(neutral, "house")).toBe(41_500);
		let good = { ...neutral, reputation: 70 };
		expect(equipmentLimit(good)).toBeGreaterThan(equipmentLimit(neutral));
		expect(homeLimit(good, "house")).toBeGreaterThan(homeLimit(neutral, "house"));
	});

	test("a home far beyond the character is lent only what they can pay back", () => {
		expect(homeLimit(accountWith({ deepest: 5 }), "mansion")).toBeLessThan(75_000);
	});

	test("cost 20% more in all, in weeks a few trips can pay", () => {
		let account = accountWith({ deepest: 5 });
		let lent = equipmentLimit(account);
		let { installment, total, weeks } = loanTerms(account, lent);
		expect(total).toBe(Math.ceil(lent * 1.2));
		expect(weeks).toBe(4);
		expect(installment).toBeLessThanOrEqual(1.6 * tripEarnings(5));
		expect(installment * weeks).toBeGreaterThanOrEqual(total);
	});

	test("cost more the more dangerous the place of the bank is", () => {
		let account = accountWith({ deepest: 5 });
		let totals = (["town", "city", "zone"] as const).map(
			(bank) => loanTerms(account, 1000, bank).total,
		);
		expect(totals).toEqual([1200, 1300, 1400]);
		let lent = lend(account, {
			bank: "zone",
			coins: 100,
			limit: 1000,
			purpose: { kind: "equipment", item: "sword-1" },
		});
		expect(done(lent).account.economy.loans[0]!.owed).toBe(140);
	});

	test("lend part of an item's price, which answers for it", () => {
		let account = accountWith({ coins: 500 });
		let { account: next, coins } = done(
			borrowForItem(account, { item: "sword-1", price: 1500, lent: 1000 }),
		);
		expect([coins, next.coins]).toEqual([1000, 1500]);
		expect(next.economy.loans).toMatchObject([
			{ purpose: { kind: "equipment", item: "sword-1" }, owed: 1200, next: 17 },
		]);
	});

	test("refuse what is too much, not enough, a second one, or one while behind", () => {
		let account = accountWith({ coins: 10 });
		let item = { item: "a", price: 100_000, lent: 99_990 };
		expect(reasonOf(borrowForItem(account, item))).toBe("limit");
		expect(reasonOf(borrowForItem(account, { ...item, lent: 100 }))).toBe("no-coins");
		expect(reasonOf(borrowForItem(account, { ...item, price: 50, lent: 51 }))).toBe("limit");
		expect(reasonOf(borrowForItem(account, { ...item, lent: 0 }))).toBe("no-coins");
		let home = { coins: 100, limit: 1000, purpose: { kind: "home" as const } };
		let owing = accountWith({ economy: { loans: [LOAN] } });
		expect(reasonOf(borrowForItem(owing, { item: "b", price: 50, lent: 50 }))).toBe("busy");
		expect(reasonOf(lend(owing, home))).toBe(null);
		let late = accountWith({ economy: { loans: [{ ...LOAN, late: 1 }] } });
		expect(reasonOf(lend(late, home))).toBe("behind");
	});
});

describe("payment day", () => {
	test("collects from the savings first, and is over with the last one", () => {
		let account = accountWith({ coins: 50, economy: { savings: 70, loans: [LOAN] } });
		let { account: next, news } = collectPayments(account, AT_HOME);
		expect(news).toEqual([{ kind: "paid", loan: "equipment", coins: 100, left: 300 }]);
		expect([next.economy.savings, next.coins]).toEqual([0, 20]);
		let rich = accountWith({ day: 31, economy: { savings: 1000, loans: [LOAN] } });
		let settled = collectPayments(rich, AT_HOME);
		expect(settled.news).toHaveLength(4);
		expect(settled.account.economy).toMatchObject({ loans: [], savings: 600 });
	});

	test("comes only on its day", () => {
		let account = accountWith({ day: 9, coins: 500, economy: { loans: [LOAN] } });
		expect(collectPayments(account, AT_HOME)).toEqual({ account, news: [] });
	});

	test("leaves the coins of someone in the dungeon, who has only the savings to pay with", () => {
		let account = accountWith({ coins: 500, economy: { loans: [LOAN] } });
		let { account: next, news } = collectPayments(account, { ...AT_HOME, isInTown: false });
		expect(news[0]!.kind).toBe("missed");
		expect(next.coins).toBe(500);
	});

	test("missed takes no coins, lowers the reputation and is owed with the next one", () => {
		let account = accountWith({ coins: 99, economy: { loans: [LOAN] } });
		let { account: next, news } = collectPayments(account, AT_HOME);
		expect(news).toEqual([{ kind: "missed", loan: "equipment", coins: 100, missed: 1 }]);
		expect([next.coins, next.reputation]).toEqual([99, 24]);
		expect(isBehind(next.economy)).toBe(true);
		let after = collectPayments({ ...next, day: 17, coins: 200 }, AT_HOME).account;
		expect(after.coins).toBe(0);
		expect(after.economy.loans[0]).toMatchObject({ owed: 200, late: 0, missed: 0 });
	});

	test("three missed in a row take the equipment back and close the loan", () => {
		let account = accountWith({ economy: { loans: [LOAN] } });
		expect(miss(account, 2).account.economy.loans).toHaveLength(1);
		let { account: next, news } = miss(account, 3);
		expect(news.at(-1)).toEqual({ kind: "seized", item: "sword-1" });
		expect(next.economy.loans).toEqual([]);
	});

	test("a piece already sold or broken cannot be taken, so the loan stays until it is paid", () => {
		let { account, news } = miss(accountWith({ economy: { loans: [LOAN] } }), 6, false);
		expect(news.every(({ kind }) => kind === "missed")).toBe(true);
		expect(account.economy.loans[0]).toMatchObject({ owed: 400, late: 400 });
	});

	test("never takes the home, however many are missed", () => {
		let loan: Loan = { ...LOAN, purpose: { kind: "home" } };
		let { account, news } = miss(accountWith({ economy: { home: "house", loans: [loan] } }), 12);
		expect(account.economy.home).toBe("house");
		expect(news.some(({ kind }) => kind === "seized")).toBe(false);
		expect(account.reputation).toBe(0);
	});
});

describe("catching up", () => {
	let behind = accountWith({
		economy: { guildDebt: 50, loans: [{ ...LOAN, late: 100, missed: 2 }] },
	});

	test("the Guild keeps half of the crystals, for the late payment first", () => {
		let first = receiveForCrystals(behind, 120);
		expect([first.kept, first.coins]).toEqual([60, 60]);
		expect(first.account.economy.loans[0]).toMatchObject({ owed: 340, late: 40, missed: 2 });
		let second = receiveForCrystals(first.account, 1000);
		expect([second.kept, second.coins]).toEqual([90, 910]);
		expect(second.account.economy).toMatchObject({ guildDebt: 0 });
		expect(second.account.economy.loans[0]).toMatchObject({ late: 0, missed: 0 });
		expect(receiveForCrystals(second.account, 1000).kept).toBe(0);
	});

	test("paying early shortens the loan, up to all of it", () => {
		let account = { ...behind, coins: 1000 };
		expect(done(payLoan(account, "equipment", 9999))).toMatchObject({ coins: 400 });
		expect(done(payLoan(account, "equipment", 9999)).account.economy.loans).toEqual([]);
		expect(reasonOf(payLoan(account, "home", 10))).toBe("nothing");
		expect(reasonOf(payLoan(behind, "equipment", 10))).toBe("no-coins");
	});

	test("the debt for rescues can be paid at the counter", () => {
		let paid = done(payGuildDebt({ ...behind, coins: 80 }, 80));
		expect([paid.coins, paid.account.coins, paid.account.economy.guildDebt]).toEqual([50, 30, 0]);
		expect(reasonOf(payGuildDebt(behind, 10))).toBe("no-coins");
		expect(reasonOf(payGuildDebt(paid.account, 10))).toBe("nothing");
	});
});

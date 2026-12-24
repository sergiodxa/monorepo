/**
 * Sixty days of two players, one trip a day: one careful, who falls once in seven trips, and one who falls
 * more often than not. Each lives by the prices and the rules of the economy, and neither is ever left
 * without a way to go down again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Account } from "./state";

import {
	borrowForItem,
	deposit,
	equipmentLimit,
	homeLimit,
	isBehind,
	loanFor,
	receiveForCrystals,
} from "./bank";
import { passDay } from "./day";
import { tripEarnings } from "./expedition";
import { buyHome, homePrice, nextHome } from "./home";
import { fundsOf, spend } from "./state";
import { accountWith } from "./test-accounts";
import { payRescue } from "./travel";

/** How someone plays. */
interface Player {
	/** The share of trips that end in a fall. */
	falls: number;
	/** Days between two new floors. */
	pace: number;
	/** Whether they borrow all the bank lends as soon as it does. */
	borrows: boolean;
}

/** The share of a trip's earnings its potions and repairs take. */
const UPKEEP = 0.25;

/** The share of a trip's earnings that comes from crystals; a job or a find gives the rest. */
const CRYSTALS = 0.5;

/** What sixty days left, and the worst of them. */
interface Life {
	account: Account;
	/** The most owed to the Guild for rescues, in trips. */
	deepestDebt: number;
	seized: number;
	missed: number;
}

/** Buys what a player with that much money would. */
function shop(account: Account, { borrows }: Player): Account {
	let next = account;
	let stage = nextHome(account.economy);
	if (stage !== null) {
		let price = homePrice(stage);
		let reserve = 2 * tripEarnings(account.deepest);
		let lent = Math.max(0, price - Math.floor(fundsOf(account) - reserve));
		let bought = lent <= homeLimit(account, stage) ? buyHome(account, lent) : null;
		if (bought !== null && isSuccess(bought)) next = bought.data.account;
	}
	if (borrows) {
		let lent = equipmentLimit(next);
		let item = { item: `sword-${next.day}`, price: lent, lent };
		let loan = borrowForItem(next, item);
		if (isSuccess(loan)) next = spend(loan.data.account, lent)!;
	}
	let saved = deposit(next, next.coins);
	return isSuccess(saved) ? saved.data.account : next;
}

/** Lives some days: a trip, a sale, the shops and a night. */
function live(seed: number, days: number, player: Player): Life {
	let random = createRandom(seed).derive("life");
	let account = accountWith({ day: 1, deepest: 1 });
	let life: Life = {
		account,
		deepestDebt: 0,
		seized: 0,
		missed: 0,
	};
	for (let day = 1; day <= days; day++) {
		let floor = 1 + Math.floor(day / player.pace);
		account = Object.assign({}, account, { deepest: floor });
		let trip = tripEarnings(floor);
		let upkeep = Math.round(trip * UPKEEP);
		account = spend(account, Math.min(upkeep, fundsOf(account)))!;
		if (random.bool(player.falls)) {
			account = payRescue({ ...account, coins: 0 }, floor).account;
		} else {
			let earned = trip * random.float(0.6, 1.4);
			let sale = receiveForCrystals(account, Math.round(earned * CRYSTALS));
			expect(sale.coins).toBeGreaterThan(0);
			account = sale.account;
			account = { ...account, coins: account.coins + Math.round(earned * (1 - CRYSTALS)) };
		}
		life.deepestDebt = Math.max(life.deepestDebt, account.economy.guildDebt / trip);
		account = shop(account, player);
		let morning = passDay(
			{ ...account, day: day + 1 },
			{ seed, speciesAt: () => ["skeleton"], isInTown: true, owns: () => true },
		);
		account = morning.account;
		life.missed += morning.news.filter(({ kind }) => kind === "missed").length;
		life.seized += morning.news.filter(({ kind }) => kind === "seized").length;
		expect(account.coins).toBeGreaterThanOrEqual(0);
		expect(account.economy.savings).toBeGreaterThanOrEqual(0);
	}
	return { ...life, account };
}

/** Forty playthroughs of one kind of player. */
function lives(days: number, player: Player): Life[] {
	return Array.from({ length: 40 }, (_, seed) => live(seed + 1, days, player));
}

/** The middle one of some numbers. */
function median(numbers: number[]): number {
	return [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)]!;
}

const CAREFUL: Player = { falls: 0.15, pace: 5, borrows: false };

const FALLER: Player = { falls: 0.6, pace: 12, borrows: false };

describe("sixty days", () => {
	test("a careful player gets a home of their own, rarely misses a payment and has money left", () => {
		let all = lives(60, CAREFUL);
		for (let { account, deepestDebt, seized } of all) {
			expect(account.economy.home).not.toBe("room");
			expect(seized).toBe(0);
			expect(deepestDebt).toBeLessThanOrEqual(1.5);
		}
		expect(median(all.map(({ missed }) => missed))).toBe(0);
		expect(median(all.map(({ account }) => fundsOf(account)))).toBeGreaterThan(tripEarnings(13));
	});

	test("one who falls often always goes down again, and owes no more than a few trips", () => {
		for (let { account, deepestDebt } of lives(60, FALLER)) {
			expect(deepestDebt).toBeLessThan(1.6);
			let calm = account;
			for (let trip = 0; trip < 6; trip++) {
				calm = receiveForCrystals(calm, Math.round(tripEarnings(calm.deepest) * CRYSTALS)).account;
			}
			expect(calm.economy.guildDebt).toBe(0);
		}
	});

	test("one who falls often and borrows all they can loses the equipment, and still gets out of it", () => {
		let all = lives(60, { ...FALLER, borrows: true });
		expect(all.some(({ missed }) => missed > 0)).toBe(true);
		for (let { account, seized } of all) {
			expect(seized * 21).toBeLessThanOrEqual(60);
			let owed = account.economy.loans.reduce((sum, loan) => sum + loan.owed, 0);
			expect(owed / tripEarnings(account.deepest)).toBeLessThan(9);
			let calm: Account = account;
			for (let day = 0; day < 28; day++) {
				let trip = Math.round(tripEarnings(calm.deepest) * CRYSTALS);
				calm = receiveForCrystals(calm, trip).account;
				calm = passDay(
					{ ...calm, day: calm.day + 1 },
					{ seed: 1, speciesAt: () => ["skeleton"], isInTown: true, owns: () => false },
				).account;
			}
			expect(isBehind(calm.economy)).toBe(false);
			expect(loanFor(calm.economy, "equipment")?.missed ?? 0).toBe(0);
		}
	});
});

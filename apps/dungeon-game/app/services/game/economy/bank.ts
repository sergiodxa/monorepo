/**
 * The bank and what is owed: savings that are always safe, any item bought for part of its worth, and
 * loans paid back each week. A player behind keeps their home and half of their crystals' price, so there
 * is always a way to go down again and catch up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Item } from "../types";

import { isPriceless, isWanted, pricesOf } from "../prices";
import { standingOf } from "../reputation";

import type {
	Account,
	BankId,
	EconomyProgress,
	HomeStage,
	Loan,
	LoanPurpose,
	Outcome,
} from "./state";

import {
	BANKS,
	GUILD_KEEPS,
	HEAVIEST_INSTALLMENT,
	HOMES,
	LOAN,
	LOAN_LIMITS,
	WEEK,
} from "./balance";
import { expeditions, tripEarnings } from "./expedition";
import { fundsOf, refuse, settle, spend, withEconomy } from "./state";

/** What a bank keeps of some coins that are left in it or taken out. */
export function feeOf(bank: BankId, coins: number): number {
	return Math.ceil(Math.floor(coins) * BANKS[bank].fee);
}

/**
 * Leaves carried coins in a bank, which keeps its fee; the savings are the same in every bank. Fails with
 * `nothing` when no coins would be saved, and `no-coins` for more than carried.
 */
export function deposit<A extends Account>(
	account: A,
	coins: number,
	bank: BankId = "town",
): Outcome<A> {
	let amount = Math.floor(coins);
	let kept = amount - feeOf(bank, amount);
	if (!(kept > 0)) return refuse("nothing");
	if (account.coins < amount) return refuse("no-coins");
	let savings = account.economy.savings + kept;
	return settle({ ...withEconomy(account, { savings }), coins: account.coins - amount }, amount);
}

/**
 * Takes coins out of the savings, less the fee of the bank. Fails with `nothing` when no coins would be
 * left to take, and `no-coins` for more than saved.
 */
export function withdraw<A extends Account>(
	account: A,
	coins: number,
	bank: BankId = "town",
): Outcome<A> {
	let amount = Math.floor(coins);
	let taken = amount - feeOf(bank, amount);
	if (!(taken > 0)) return refuse("nothing");
	if (account.economy.savings < amount) return refuse("no-coins");
	let savings = account.economy.savings - amount;
	return settle({ ...withEconomy(account, { savings }), coins: account.coins + taken }, taken);
}

/** Pays for an item handed to the bank, which the caller takes away. Fails with `nothing` for a gift, and `mythic` for what has no price. */
export function sellToBank<A extends Account>(account: A, item: Item): Outcome<A> {
	if (isPriceless(item)) return refuse("mythic");
	if (!isWanted(item)) return refuse("nothing");
	let paid = pricesOf(account, item).bank;
	return settle({ ...account, coins: account.coins + paid }, paid);
}

/** The most the bank lends for equipment. */
export function equipmentLimit({ deepest, reputation }: Account): number {
	return expeditions(LOAN_LIMITS[standingOf(reputation)].equipment, deepest);
}

/** The most a bank lends for a home: a share of its price, within what the character can pay back. */
export function homeLimit(
	{ deepest, reputation }: Account,
	stage: HomeStage,
	bank: BankId = "town",
): number {
	let share = Math.floor(HOMES[stage].price * LOAN_LIMITS[standingOf(reputation)].home);
	let payable = (HEAVIEST_INSTALLMENT * LOAN.weeks * tripEarnings(deepest)) / BANKS[bank].cost;
	return Math.min(share, Math.floor(payable));
}

/** What a loan would cost. */
export interface LoanTerms {
	/** The coins paid back in all. */
	total: number;
	/** The weekly payments. */
	weeks: number;
	/** The coins of each one; the last may be smaller. */
	installment: number;
}

/** What paying back an amount takes: as many weeks as keep each payment within the reach of a few trips. */
export function loanTerms({ deepest }: Account, lent: number, bank: BankId = "town"): LoanTerms {
	let total = Math.ceil(lent * BANKS[bank].cost);
	let pace = LOAN.pace * tripEarnings(deepest);
	let installment = Math.ceil(total / Math.min(LOAN.weeks, Math.max(1, Math.round(total / pace))));
	return { total, weeks: Math.ceil(total / installment), installment };
}

/** The loan the character has for a kind of purpose, or null. */
export function loanFor({ loans }: EconomyProgress, kind: LoanPurpose["kind"]): Loan | null {
	return loans.find(({ purpose }) => purpose.kind === kind) ?? null;
}

/** Whether a payment's day passed and part of it is still to be paid. */
export function isBehind({ loans }: EconomyProgress): boolean {
	return loans.some(({ late }) => late > 0);
}

/**
 * Lends some coins within a limit, one loan of each kind at a time. Fails with `nothing`, `busy` while one
 * of its kind is open, `behind` while a payment is late, and `limit`.
 */
export function lend<A extends Account>(
	account: A,
	{
		bank = "town",
		coins,
		limit,
		purpose,
	}: { bank?: BankId; coins: number; limit: number; purpose: LoanPurpose },
): Outcome<A> {
	let { day, economy } = account;
	let lent = Math.floor(coins);
	if (!(lent > 0)) return refuse("nothing");
	if (loanFor(economy, purpose.kind) !== null) return refuse("busy");
	if (isBehind(economy)) return refuse("behind");
	if (lent > limit) return refuse("limit");
	let { installment, total } = loanTerms(account, lent, bank);
	let loan: Loan = { purpose, owed: total, installment, next: day + WEEK, late: 0, missed: 0 };
	let next = withEconomy(account, { loans: [...economy.loans, loan] });
	return settle({ ...next, coins: account.coins + lent }, lent);
}

/** An item bought with a loan: its id, its price, how much of the price is lent, and the bank that lends it. */
export interface FinancedItem {
	bank?: BankId;
	item: string;
	price: number;
	lent: number;
}

/**
 * Lends part or all of an item's price, in coins to buy it at once; the item answers for the loan. Fails
 * as {@link lend} does, with `limit` also for more than the price, and with `no-coins` when the loan and
 * the character's coins fall short of it.
 */
export function borrowForItem<A extends Account>(
	account: A,
	{ bank, item, lent, price }: FinancedItem,
): Outcome<A> {
	if (lent <= price && fundsOf(account) + lent < price) return refuse("no-coins");
	let limit = Math.min(price, equipmentLimit(account));
	return lend(account, { bank, coins: lent, limit, purpose: { kind: "equipment", item } });
}

/** The loans once some coins go to one of them: first to what is late, and gone once all is paid. */
function reduce(loans: Loan[], loan: Loan, coins: number): Loan[] {
	let late = Math.max(0, loan.late - coins);
	let paid = { ...loan, owed: loan.owed - coins, late, missed: late === 0 ? 0 : loan.missed };
	return loans.map((one) => (one === loan ? paid : one)).filter(({ owed }) => owed > 0);
}

/**
 * Pays some of a loan before its day, or all that is left, whichever is less; it shortens the loan. Fails
 * with `nothing` without that loan or without coins to pay, and `no-coins`.
 */
export function payLoan<A extends Account>(
	account: A,
	kind: LoanPurpose["kind"],
	coins: number,
): Outcome<A> {
	let loan = loanFor(account.economy, kind);
	if (loan === null || !(coins >= 1)) return refuse("nothing");
	let amount = Math.min(loan.owed, Math.floor(coins));
	let paid = spend(account, amount);
	if (paid === null) return refuse("no-coins");
	return settle(withEconomy(paid, { loans: reduce(account.economy.loans, loan, amount) }), amount);
}

/** Pays some of what is owed to the Guild for rescues, up to all of it. Fails with `nothing` and `no-coins`. */
export function payGuildDebt<A extends Account>(account: A, coins: number): Outcome<A> {
	let { guildDebt } = account.economy;
	let amount = Math.min(guildDebt, Math.floor(coins));
	if (!(amount > 0)) return refuse("nothing");
	let paid = spend(account, amount);
	if (paid === null) return refuse("no-coins");
	return settle(withEconomy(paid, { guildDebt: guildDebt - amount }), amount);
}

/** What the Guild keeps from a sale of crystals: up to half, and never more than what is late or owed to it. */
export function keptFromCrystals({ economy }: Account, paid: number): number {
	let late = economy.loans.reduce((sum, loan) => sum + loan.late, 0);
	return Math.min(Math.floor(paid * GUILD_KEEPS), late + economy.guildDebt);
}

/**
 * Pays the character for crystals after keeping {@link keptFromCrystals}, which goes to late payments
 * first and then to the debt for rescues. `coins` is what the character receives.
 */
export function receiveForCrystals<A extends Account>(
	account: A,
	paid: number,
): { account: A; coins: number; kept: number } {
	let kept = keptFromCrystals(account, paid);
	let left = kept;
	let { guildDebt, loans } = account.economy;
	for (let loan of loans) {
		let part = Math.min(left, loan.late);
		if (part === 0) continue;
		loans = reduce(loans, loan, part);
		left -= part;
	}
	let coins = paid - kept;
	let next = withEconomy(account, { guildDebt: guildDebt - left, loans });
	return { account: { ...next, coins: account.coins + coins }, coins, kept };
}

/** What a payday needs to know besides the account. */
export interface Payday {
	/** Whether the coins carried are within the bank's reach, or only the savings. */
	isInTown: boolean;
	/** Whether the character still has an item, by its id. */
	owns: (item: string) => boolean;
}

/** What came of a payment's day. */
export type PaymentNews =
	| { kind: "paid"; loan: LoanPurpose["kind"]; coins: number; left: number }
	| { kind: "missed"; loan: LoanPurpose["kind"]; coins: number; missed: number }
	| { kind: "seized"; item: string };

/** One loan on its day: paid whole with anything late, or missed, and settled with the item in the end. */
function collect<A extends Account>(
	account: A,
	loan: Loan,
	{ isInTown, owns }: Payday,
): { account: A; news: PaymentNews[] } {
	let { economy, reputation } = account;
	let due = Math.min(loan.owed, loan.late + loan.installment);
	let { kind } = loan.purpose;
	let today = { ...loan, next: loan.next + WEEK };
	let loans = economy.loans.map((one) => (one === loan ? today : one));
	let reach = isInTown ? fundsOf(account) : economy.savings;
	if (reach >= due) {
		let savings = Math.max(0, economy.savings - due);
		let coins = account.coins - (due - (economy.savings - savings));
		let next = withEconomy(account, { loans: reduce(loans, today, due), savings });
		let news: PaymentNews = { kind: "paid", loan: kind, coins: due, left: loan.owed - due };
		return { account: { ...next, coins }, news: [news] };
	}
	let missed = loan.missed + 1;
	let late = { ...today, late: due, missed };
	let news: PaymentNews[] = [{ kind: "missed", loan: kind, coins: due, missed }];
	let left = loans.map((one) => (one === today ? late : one));
	let { purpose } = loan;
	if (missed >= LOAN.patience && purpose.kind === "equipment" && owns(purpose.item)) {
		news.push({ kind: "seized", item: purpose.item });
		left = left.filter((one) => one !== late);
	}
	let next = withEconomy(account, { loans: left });
	return { account: { ...next, reputation: Math.max(0, reputation + LOAN.missed) }, news };
}

/**
 * Collects the payments whose day has come, from the savings and then from the coins within reach. After
 * three missed in a row the bank takes back the equipment and forgets the loan; one for equipment the
 * character no longer has, or for the home, stays until it is paid.
 */
export function collectPayments<A extends Account>(
	account: A,
	payday: Payday,
): { account: A; news: PaymentNews[] } {
	let next = account;
	let news: PaymentNews[] = [];
	for (let kind of ["equipment", "home"] as const) {
		let loan = loanFor(next.economy, kind);
		while (loan !== null && loan.next <= account.day) {
			let collected = collect(next, loan, payday);
			next = collected.account;
			news.push(...collected.news);
			loan = loanFor(next.economy, kind);
		}
	}
	return { account: next, news };
}

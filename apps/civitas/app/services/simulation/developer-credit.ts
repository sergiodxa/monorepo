/**
 * Credit for the city's developers: under a growing pace, outside lenders fund what a developer
 * lacks for a building whose site already pays for itself, against a share of equity the
 * developer holds. Businesses repay monthly, and what they cannot pay waits as arrears.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

/** What the city's businesses owe outside lenders, in whole centavos. */
export interface DeveloperCredit {
	/** Principal still owed plus any payment left unpaid. */
	outstanding: number;
	/** Payments that fell due and went unpaid; part of `outstanding`. */
	arrears: number;
}

/** The share of a building's outlay a developer must hold before lenders fund the rest. */
export const EQUITY_SHARE = 0.3;

/** Yearly interest on developer credit, as a fraction. */
export const CREDIT_RATE = 0.08;

/** Months over which each month's payment clears the principal. */
export const CREDIT_TERM_MONTHS = 120;

/** The city's developer credit, nothing owed for a save or a game that never borrowed. */
export function creditOf(world: World): DeveloperCredit {
	return world.data.developerCredit ?? { outstanding: 0, arrears: 0 };
}

/**
 * Whether the city's businesses can start a building costing `outlay` centavos: from their own
 * funds at a fixed pace, otherwise with lenders funding up to the share past their equity, while
 * no payment is in arrears.
 */
export function canFund(world: World, outlay: number): boolean {
	let balance = world.balance(world.data.city.businesses);
	if (balance >= outlay) return true;
	if (world.data.config.settings.growthPace === "fixed") return false;
	if (creditOf(world).arrears > 0) return false;
	return balance >= Math.ceil(outlay * EQUITY_SHARE);
}

/**
 * Borrows what the businesses lack to pay `outlay`, when `canFund` allows it; the centavos lent,
 * for `repayUnspent` when the building does not start after all.
 */
export function borrowFor(world: World, outlay: number): number {
	let { businesses, external } = world.data.city;
	let shortfall = outlay - world.balance(businesses);
	if (shortfall <= 0 || !canFund(world, outlay)) return 0;
	let lent = world.transfer(external, businesses, shortfall, "developer-credit");
	let credit = creditOf(world);
	world.data.developerCredit = { ...credit, outstanding: credit.outstanding + lent };
	return lent;
}

/** Returns credit borrowed for a building that did not start, as though it was never lent. */
export function repayUnspent(world: World, lent: number) {
	if (lent <= 0) return;
	let { businesses, external } = world.data.city;
	let repaid = world.transfer(businesses, external, lent, "developer-credit");
	let credit = creditOf(world);
	world.data.developerCredit = { ...credit, outstanding: Math.max(0, credit.outstanding - repaid) };
}

/**
 * Charges the month's interest and a term's share of the principal, plus any arrears, from what
 * the businesses hold. What they cannot pay becomes arrears and stays owed, so nothing is
 * written off and no money is created.
 */
export function serviceCredit(world: World) {
	let credit = creditOf(world);
	if (credit.outstanding <= 0) return;
	let { businesses, external } = world.data.city;
	let principal = credit.outstanding - credit.arrears;
	let interest = Math.ceil((principal * CREDIT_RATE) / 12);
	let amortization = Math.min(principal, Math.ceil(principal / CREDIT_TERM_MONTHS));
	let due = interest + amortization + credit.arrears;
	let paid = world.transfer(
		businesses,
		external,
		Math.min(due, Math.max(0, world.balance(businesses))),
		"credit-service",
	);
	world.data.developerCredit = {
		outstanding: credit.outstanding + interest - paid,
		arrears: due - paid,
	};
}

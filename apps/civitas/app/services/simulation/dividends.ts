/**
 * Business profits paid out to their owners: under a growing pace the city's businesses keep a
 * reserve of months of their own spending and pay part of anything above it as dividends, most
 * to the city's households and the rest to owners outside, so profits circulate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

/** Months of their own spending businesses keep before paying anything out. */
export const RESERVE_MONTHS = 6;

/** The share of funds above the reserve paid out each month. */
export const PAYOUT_SHARE = 0.25;

/** The share of dividends the city's households receive; owners outside the city take the rest. */
export const HOUSEHOLD_OWNED_SHARE = 0.8;

/** What the city's businesses spent this month so far, in centavos, from their books. */
export function businessSpending(world: World): number {
	let books = world.data.ledger.current[world.data.city.businesses] ?? {};
	let spent = 0;
	for (let amount of Object.values(books)) if (amount < 0) spent -= amount;
	return spent;
}

/**
 * Pays this month's dividends at a growing pace: `PAYOUT_SHARE` of what businesses hold above
 * `RESERVE_MONTHS` of this month's spending, split between households and outside owners.
 * A fixed pace pays nothing, so businesses keep every profit.
 */
export function payDividends(world: World) {
	if (world.data.config.settings.growthPace === "fixed") return;
	let { businesses, external, households } = world.data.city;
	let reserve = RESERVE_MONTHS * businessSpending(world);
	let surplus = world.balance(businesses) - reserve;
	if (surplus <= 0) return;
	let payout = Math.floor(surplus * PAYOUT_SHARE);
	let local = Math.floor(payout * HOUSEHOLD_OWNED_SHARE);
	world.transfer(businesses, households, local, "dividends");
	world.transfer(businesses, external, payout - local, "dividends");
}

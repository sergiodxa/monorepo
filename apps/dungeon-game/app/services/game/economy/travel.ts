/**
 * Getting home and getting down for coins: the Guild's rescue after a fall, the paid trip home from a safe
 * zone, and the transport to the floor cities the character has reached.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Account, Outcome } from "./state";

import { RESCUE, TRAVEL } from "./balance";
import { askedFrom, expeditions, tripEarnings } from "./expedition";
import { fundsOf, refuse, settle, spend, withEconomy } from "./state";

/** The coins the Guild asks for a rescue from a floor, whatever the character's reputation. */
export function rescueFee(floor: number): number {
	return expeditions(RESCUE.fee, floor);
}

/**
 * Pays the Guild for a rescue with all there is, and the rest becomes debt without interest. The debt for
 * rescues stops growing at a few fees for that floor, so a few good trips always clear it.
 */
export function payRescue<A extends Account>(
	account: A,
	floor: number,
): { account: A; coins: number; owed: number } {
	let fee = rescueFee(floor);
	let coins = Math.min(fee, fundsOf(account));
	let { guildDebt } = account.economy;
	let most = Math.max(guildDebt, expeditions(RESCUE.most, floor));
	let owed = Math.min(most, guildDebt + fee - coins) - guildDebt;
	let paid = spend(account, coins)!;
	return { account: withEconomy(paid, { guildDebt: guildDebt + owed }), coins, owed };
}

/** The coins of a safe trip home from a floor. */
export function tripHomePrice({ reputation }: Account, floor: number): number {
	return askedFrom(reputation, TRAVEL.home * tripEarnings(floor));
}

/** Pays for a safe trip home from the safe zone of a floor. Fails with `no-coins`. */
export function payTripHome<A extends Account>(account: A, floor: number): Outcome<A> {
	let price = tripHomePrice(account, floor);
	let paid = spend(account, price);
	return paid === null ? refuse("no-coins") : settle(paid, price);
}

/** The coins of the transport down to a floor city. */
export function transportPrice({ reputation }: Account, city: number): number {
	return askedFrom(reputation, TRAVEL.down * tripEarnings(city));
}

/** Pays for the transport to one of the floor cities visited. Fails with `unvisited` and `no-coins`. */
export function payTransport<A extends Account>(
	account: A,
	city: number,
	visited: ReadonlyArray<number>,
): Outcome<A> {
	if (!visited.includes(city)) return refuse("unvisited");
	let price = transportPrice(account, city);
	let paid = spend(account, price);
	return paid === null ? refuse("no-coins") : settle(paid, price);
}

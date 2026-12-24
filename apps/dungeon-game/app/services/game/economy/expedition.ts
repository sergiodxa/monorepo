/**
 * The unit every price is worked out from: what a typical trip to a floor earns, with its crystals, its
 * jobs and what it finds. Prices measured in it keep their weight however deep the player goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SURCHARGE } from "../balance";
import { standingOf } from "../reputation";

import { EXPEDITION, ROUNDING } from "./balance";

/** The coins a typical trip to a floor earns; the first floor counts for a character who has not gone down. */
export function tripEarnings(floor: number): number {
	let deep = Math.max(1, floor);
	let climb = Math.min(deep, EXPEDITION.steady) ** EXPEDITION.growth;
	return EXPEDITION.firstFloor * climb * Math.max(1, deep / EXPEDITION.steady);
}

/** A price in coins that reads well: small ones exact, larger ones in steps. */
export function roundPrice(coins: number): number {
	let step = coins < ROUNDING.from ? 1 : ROUNDING.step;
	return Math.round(coins / step) * step;
}

/** The coins of some expeditions to a floor. */
export function expeditions(count: number, floor: number): number {
	return roundPrice(count * tripEarnings(floor));
}

/** A price as someone in the town asks it from a character with a reputation. */
export function askedFrom(reputation: number, price: number): number {
	return roundPrice(price * SURCHARGE[standingOf(reputation)]);
}

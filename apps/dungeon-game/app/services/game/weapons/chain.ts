/**
 * Which hit comes next. Each hand goes through its own weapon's chain, and one hand's hits keep the
 * other's place, so alternating mixes two weapons in a longer chain. A finisher starts both over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hand } from "../types";

import type { Fighting } from "./moves";

import { isShooting, MOVES, SHOTS } from "./moves";

/**
 * The next step of each hand, and the time left to press it. The hits of what fills both hands count in
 * the right one, whichever button they come from.
 */
export interface Chain {
	right: number;
	left: number;
	time: number;
}

/** How many hits a weapon's chain has, its finisher included. */
export function lengthOf(weapon: Fighting): number {
	return (isShooting(weapon) ? SHOTS[weapon] : MOVES[weapon]).chain.length;
}

/** Whether a step is the hit that ends a weapon's chain. */
export function isFinisher(weapon: Fighting, step: number): boolean {
	return step >= lengthOf(weapon) - 1;
}

/** The step a hand's next hit plays: the one it was at, or the first once the chain has gone cold. */
export function stepFor(chain: Chain, hand: Hand, weapon: Fighting): number {
	if (chain.time <= 0) return 0;
	return Math.min(chain[hand], lengthOf(weapon) - 1);
}

/** The chain after a hand's hit begins. Its time starts when that hit ends. */
export function advance(chain: Chain, hand: Hand, weapon: Fighting): Chain {
	let step = stepFor(chain, hand, weapon);
	if (isFinisher(weapon, step)) return { right: 0, left: 0, time: 0 };
	let kept = chain.time > 0 ? chain : { right: 0, left: 0 };
	return { right: kept.right, left: kept.left, time: 0, [hand]: step + 1 };
}

/**
 * Which hit comes next. Each hand goes through its own weapon's chain, and one hand's hits keep the
 * other's place, so alternating mixes two weapons in a longer chain. A finisher starts both over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hand } from "../types";

import type { Fighting } from "./moves";

import { BOW, isTwoHanded, MOVES } from "./moves";

/** The next step of each hand, and the time left to press it. */
export interface Chain {
	step: number;
	off: number;
	time: number;
}

/** How many hits a weapon's chain has, its finisher included. */
export function lengthOf(weapon: Fighting): number {
	return weapon === "bow" ? BOW.chain.length : MOVES[weapon].chain.length;
}

/** Whether a step is the hit that ends a weapon's chain. */
export function isFinisher(weapon: Fighting, step: number): boolean {
	return step >= lengthOf(weapon) - 1;
}

/** Which of its steps a hand continues with. Both hands of a two-handed weapon share one chain. */
function placeOf(hand: Hand, weapon: Fighting): "step" | "off" {
	return hand === "off" && !isTwoHanded(weapon) ? "off" : "step";
}

/** The step a hand's next hit plays: the one it was at, or the first once the chain has gone cold. */
export function stepFor(chain: Chain, hand: Hand, weapon: Fighting): number {
	if (chain.time <= 0) return 0;
	return Math.min(chain[placeOf(hand, weapon)], lengthOf(weapon) - 1);
}

/** The chain after a hand's hit begins. Its time starts when that hit ends. */
export function advance(chain: Chain, hand: Hand, weapon: Fighting): Chain {
	let step = stepFor(chain, hand, weapon);
	if (isFinisher(weapon, step)) return { step: 0, off: 0, time: 0 };
	let kept = chain.time > 0 ? chain : { step: 0, off: 0 };
	return { step: kept.step, off: kept.off, time: 0, [placeOf(hand, weapon)]: step + 1 };
}

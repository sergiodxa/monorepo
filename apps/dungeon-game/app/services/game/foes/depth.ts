/**
 * How foes grow with depth. On the first stratum each floor adds the same amount; below it, what they
 * resist follows what a character's levels and weapons add to a hit, so a fight takes as many hits on
 * floor 60 as on floor 10.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DEPTH } from "../balance";

/** The last floor where each one adds the same amount, and what every floor after it multiplies. */
export const TOUGHER = { from: 15, each: 1.086 } as const;

/** What a floor multiplies the protection of a foe by, up to the end of the first stratum. */
export function protectionAt(floor: number): number {
	return 1 + (Math.min(TOUGHER.from, floor) - 1) * DEPTH.protection;
}

/** What a floor divides every hit on a foe by, which is 1 on the first stratum. */
export function toughnessAt(floor: number): number {
	return TOUGHER.each ** Math.max(0, floor - TOUGHER.from);
}

/** What a number that changes with depth is on a floor: its first value up to `from`, its last from `to` on, and the way between them. */
export function between(
	{ from, to }: { from: number; to: number },
	{ first, last }: { first: number; last: number },
	floor: number,
): number {
	return first + (last - first) * Math.min(1, Math.max(0, (floor - from) / (to - from)));
}

/** What a floor multiplies the power of a foe's attacks by. */
export function mightAt(floor: number): number {
	return 1 + (floor - 1) * DEPTH.power;
}

/**
 * How the beings of an element carry their hands, which every one of them shares: they swing as it moves,
 * and the one that strikes rises before the blow and comes down with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../creature";
import type { Point } from "../figure";

/** Where a hand is from its shoulder in a moment; the side is -1 for the left and 1 for the right. */
export function handOf({ step, thrust, view }: Moment, side: number): Point {
	let isSide = view === "side";
	let isStriking = isSide ? side > 0 : side === (view === "up" ? 1 : -1);
	if (isStriking && thrust < 0) return [side * (isSide ? -5 : 5), -11 * -thrust];
	if (isStriking && thrust > 0) return isSide ? [13, 2] : [side * -2, view === "up" ? -8 : 10];
	return [isSide ? side * 4 + step * 2 : side * 5, 7 - step * side];
}

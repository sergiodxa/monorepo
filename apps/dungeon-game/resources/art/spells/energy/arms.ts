/**
 * Several arms at the same distance from each other. Shared by the animations of the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { curve, limb } from "../../creatures/figure";
import { around } from "../effect";

/** An arm of light that curls as it leaves the middle, which is what tells energy from any other light. */
function arm(turn: number, from: number, to: number, curl: number, width: number, key: string) {
	let places = Array.from({ length: 5 }, (_, index): Point => {
		let share = index / 4;
		return around(turn + curl * share, from + (to - from) * share);
	});
	return limb(curve(places), width, width * 0.25, key);
}

/** Several arms at the same distance from each other. */
export function arms(
	count: number,
	{ curl, from, to, width }: { from: number; to: number; curl: number; width: number },
	key: string,
	turned = 0,
): Shape[] {
	return Array.from({ length: count }, (_, index) =>
		arm((index + turned) / count, from, to, curl, width, key),
	);
}

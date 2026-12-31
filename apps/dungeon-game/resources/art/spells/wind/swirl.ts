/**
 * Arms of wind that close on the middle as they turn, thinner the further in they go. Shared by the animations
 * of the magic of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

/** A turn brought back between 0 and 1. */
function wrap(turn: number): number {
	return ((turn % 1) + 1) % 1;
}

/** Arms of wind that close on the middle as they turn, thinner the further in they go. */
export function swirl(
	radius: number,
	{ arms, from, spin, twist }: { arms: number; from: number; spin: number; twist: number },
): Shape {
	return (x, y) => {
		let share = Math.hypot(x, y) / radius;
		if (share > 1 || share < from) return null;
		let phase = wrap((Math.atan2(y, x) / (Math.PI * 2)) * arms - spin + twist * share);
		let wide = 0.1 + share * 0.14;
		if (phase > wide) return null;
		if (phase < wide * 0.3) return "w";
		return phase < wide * 0.65 ? "i" : "h";
	};
}

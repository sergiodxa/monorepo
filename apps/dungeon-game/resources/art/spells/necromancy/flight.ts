/**
 * A ball of darkness with a tail, which flies to the right. One of the animations of the magic of necromancy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { DARKNESS, animate } from "../effect";

/** A ball of darkness with a tail, which flies to the right. */
export const FLIGHT: Animation = animate(
	{ frames: 4, rate: 12, loops: true, width: 30, height: 16, anchor: [21, 8] },
	DARKNESS,
	(effect, frame) => {
		let sway = frame % 2 === 0 ? 1 : -1;
		let tail = (key: string, wide: number, long: number): Shape =>
			limb(
				[
					[-long, sway * 1.6],
					[-long * 0.5, -sway],
					[0, 0],
				],
				0.6,
				wide,
				key,
			);
		effect.mark(tail("G", 4.4, 17), tail("g", 3, 13));
		effect.draw(ball(0, 0, 4.2, 4.2, "P"));
		effect.mark(ball(0.4, 0, 2.9, 2.9, "V"), ball(0.8, 0, 1.6 + (frame % 2) * 0.4, 1.7, "K"));
		effect.mark(ball(1.8, -1.6, 0.9, 0.9, "w"));
	},
);

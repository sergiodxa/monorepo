/**
 * A whirlwind over the place it drags foes to. One of the animations of the magic of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { WIND, animate, patch } from "../effect";

import { carried } from "./carried";
import { funnel } from "./funnel";
import { swirl } from "./swirl";

/** A whirlwind over the place it drags foes to. Half of a turn brings its two arms back to the first frame. */
export function whirl(radius: number): Animation {
	let size = radius * 2 + 8;
	let frames = 6;
	return animate(
		{
			width: size,
			height: size + 8,
			anchor: [size / 2, size / 2 + 8],
			frames,
			rate: 14,
			loops: true,
		},
		WIND,
		(effect, frame) => {
			let spin = frame / frames;
			effect.mark(patch(radius, "D", "d"));
			effect.mark(swirl(radius * 0.97, { arms: 3, from: 0.2, spin, twist: 1.7 }));
			effect.mark(...carried(radius, Math.round(radius * 0.4), spin));
			effect.mark(ball(0, 1, 7, 3, "G"), ...funnel(radius * 0.8, radius * 0.24, spin));
		},
	);
}

/**
 * The shadow of the rock as it comes down, which fills the place it will hurt. One of the animations of the
 * magic of fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { FIRE, animate, ring } from "../effect";

/** The shadow of the rock as it comes down, which fills the place it will hurt. */
export const shadow = animate(
	{ width: 88, height: 88, anchor: [44, 44], frames: 6, rate: 6 / 0.7, loops: false },
	FIRE,
	(effect, frame) => {
		let radius = 42 * (0.4 + (frame / 5) * 0.6);
		effect.mark(
			ring(42, 1.5, "R", 1, 16, frame / 48),
			ball(0, 0, radius, radius, "D"),
			ball(0, 0, radius * 0.72, radius * 0.72, "d"),
		);
	},
);

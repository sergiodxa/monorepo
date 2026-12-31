/**
 * A shield that comes out of the floor. One of the animations of the magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, puffs } from "../effect";

import { PROTECTION } from "./colors";
import { drawStanding } from "./draw-standing";

/** A shield that comes out of the floor. */
export const rising = animate(
	{ width: 32, height: 38, anchor: [16, 30], frames: 5, rate: 18, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 5;
		drawStanding(effect, Math.min(1, share * 1.15));
		effect.mark(...puffs(6, 5 + share * 8, 3.4 * (1.15 - share), "sm", share));
	},
);

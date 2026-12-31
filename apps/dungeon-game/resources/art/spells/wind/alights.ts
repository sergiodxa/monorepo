/**
 * A funnel comes down to the floor, opens and lets go of whoever it carried. One of the animations of the
 * magic of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WIND, animate, patch, ring } from "../effect";

import { carried } from "./carried";
import { funnel } from "./funnel";

/** A funnel comes down to the floor, opens and lets go of whoever it carried. */
export const alights = animate(
	{ width: 64, height: 76, anchor: [32, 60], frames: 9, rate: 14, loops: false },
	WIND,
	(effect, frame) => {
		let share = frame / 8;
		let tall = 52 * Math.sin(Math.min(1, 0.25 + share * 0.8) * Math.PI);
		effect.mark(patch(6 + share * 8, "D", "d"));
		effect.mark(ring(8 + share * 20, 1.8 - share, share > 0.6 ? "h" : "j", 0.45, 5, share));
		effect.mark(...carried(26, 9, share * 1.5));
		if (tall > 7) effect.mark(...funnel(tall, 9 + share * 9, share * 1.5));
	},
);

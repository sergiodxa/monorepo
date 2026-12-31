/**
 * One of the shields of the wall, with a light that crosses it now and then. One of the animations of the
 * magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate } from "../effect";

import { PROTECTION } from "./colors";
import { drawStanding } from "./draw-standing";

/** One of the shields of the wall, with a light that crosses it now and then. */
export const shield = animate(
	{ width: 28, height: 34, anchor: [14, 27], frames: 12, rate: 10, loops: true },
	PROTECTION,
	(effect, frame) => {
		drawStanding(effect, 1);
		if (frame > 4) return;
		let across = -8 + frame * 4;
		effect.mark((x, y) => {
			let isInside = Math.hypot(x, y + 11) < 8.6;
			return isInside && Math.abs(x + (y + 11) * 0.5 - across) < 1.1 ? "h" : null;
		});
	},
);

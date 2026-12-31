/**
 * The barrier as it opens: a shield of light that swells to every side and lets go of its rim. One of the
 * animations of the magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, rays, ring } from "../effect";

import { aspis } from "./aspis";
import { LIT } from "./bronze";
import { PROTECTION } from "./colors";
import { sparks } from "./sparks";

/** The barrier as it opens: a shield of light that swells to every side and lets go of its rim. */
export const opening = animate(
	{ width: 88, height: 84, anchor: [44, 48], frames: 6, rate: 18, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 6;
		let far = 38 * Math.min(1, 0.4 + share * 0.6);
		if (frame < 3) {
			let { body, marks } = aspis([0, -6], 12 + frame * 6, 1, LIT);
			effect.mark(...body, ...marks);
		}
		effect.mark(ring(far, 3.2 - share * 2.2, share > 0.6 ? "g" : "y", 0.94));
		if (share < 0.9) effect.mark(ring(far - 6, 1.6 - share, "g", 0.94, 10, share * 0.1));
		if (frame < 3) effect.mark(...rays(8, 12 + frame * 5, 24 + frame * 5, 1.8, "y", 0.3));
		effect.mark(...sparks(14, 37, share, 111));
	},
);

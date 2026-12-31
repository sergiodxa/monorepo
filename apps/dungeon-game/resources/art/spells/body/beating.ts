/**
 * The burst of a frenzy that starts: a heart that beats twice. One of the animations of the magic of the body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, rays, ring } from "../effect";

import { BODY } from "./colors";
import { moved } from "./moved";

/** The burst of a frenzy that starts: a heart that beats twice. */
export const beating = animate(
	{ width: 72, height: 64, anchor: [36, 44], frames: 8, rate: 16, loops: false },
	BODY,
	(effect, frame) => {
		let share = (frame % 4) / 3;
		let isLast = frame > 3;
		effect.mark(
			moved(
				ring((isLast ? 14 : 8) + share * 14, 2.6 - share * 1.8, share > 0.6 ? "g" : "r"),
				0,
				-10,
			),
		);
		if (share < 0.6)
			effect.mark(
				...rays(9, 12, (isLast ? 26 : 20) - share * 4, 1.6, "h", 0.3).map((ray) =>
					moved(ray, 0, -10),
				),
			);
	},
);

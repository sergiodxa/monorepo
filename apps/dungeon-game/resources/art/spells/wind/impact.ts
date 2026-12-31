/**
 * The blade as it breaks: curls that open and thin out. One of the animations of the magic of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, curve, limb } from "../../creatures/figure";
import { WIND, animate, around } from "../effect";

/** The blade as it breaks: curls that open and thin out. */
export const impact = animate(
	{ width: 36, height: 36, anchor: [18, 18], frames: 5, rate: 18, loops: false },
	WIND,
	(effect, frame) => {
		let share = frame / 4;
		if (frame === 0) effect.draw(ball(0, 0, 6, 6, "ij"));
		for (let index = 0; index < 5; index++) {
			let turn = index / 5 + share * 0.22;
			let far = 5 + share * 10;
			let curl = curve([
				around(turn - 0.13, far * 0.7),
				around(turn, far),
				around(turn + 0.12, far * 1.02),
			]);
			if (share < 0.7) effect.draw(limb(curl, 1.7 - share, 0.5, "j"));
			effect.mark(limb(curl, 1.2 - share * 0.8, 0.3, share > 0.7 ? "h" : "w"));
		}
	},
);

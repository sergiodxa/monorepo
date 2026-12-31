/**
 * What stays for an instant where a blink passed: streaks of light and a feather that lets go. One of the
 * animations of the magic of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { limb } from "../../creatures/figure";
import { animate } from "../effect";

import { PORTAL } from "./colors";
import { feather } from "./feather";

/** What stays for an instant where a blink passed: streaks of light and a feather that lets go. */
export const trail: Animation = animate(
	{ width: 30, height: 34, anchor: [15, 27], frames: 6, rate: 15, loops: false },
	PORTAL,
	(effect, frame) => {
		let share = frame / 5;
		let thin = 1 - share;
		for (let index = 0; index < 4; index++) {
			let x = -6 + index * 4;
			let tall = (16 - Math.abs(index - 1.5) * 4) * (1 - share * 0.6);
			let y = -4 - share * 5;
			let key = index % 2 === 0 ? "g" : "h";
			effect.mark(
				limb(
					[
						[x, y],
						[x, y - tall],
					],
					1.8 * thin + 0.2,
					0.4,
					key,
				),
			);
		}
		if (frame < 5)
			effect.draw(...feather([share * 5, -8 + share * 8], 0.6 + share * 0.3, 6 * thin + 2));
	},
);

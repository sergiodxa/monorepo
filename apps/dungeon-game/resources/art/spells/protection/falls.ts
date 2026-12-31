/**
 * Somebody of marble who falls: pieces of a statue that drop, and their dust. One of the animations of the
 * magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate, puffs, scatter, splinter } from "../effect";

import { PROTECTION } from "./colors";

/** Somebody of marble who falls: pieces of a statue that drop, and their dust. */
export const falls: Animation = animate(
	{ width: 76, height: 72, anchor: [38, 56], frames: 9, rate: 13, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = frame / 8;
		if (share < 0.9) effect.mark(...puffs(9, 6 + share * 18, 5 * (1 - share), "sm", share));
		for (let index = 0; index < 13; index++) {
			if (share > 0.7 && index % 3 === frame % 3) continue;
			let away = (scatter(index, 123) - 0.5) * 54 * Math.min(1, share * 1.6);
			let from = 4 + scatter(index, 124) * 30;
			let drop =
				Math.min(from, share * share * 90) - Math.sin(Math.min(1, share * 2) * Math.PI) * 6;
			let long = 2.4 + scatter(index, 125) * 3.4;
			effect.draw(
				...splinter([away, -from + drop], scatter(index, 126) + share * 0.6, long, 2.2, "s", "M"),
			);
		}
	},
);

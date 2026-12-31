/**
 * The spit that splashes. One of the animations of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, around, puffs } from "../effect";

import { SOUND } from "./colors";
import { sparkle } from "./sparkle";

/** The spit that splashes. */
export const splash = animate(
	{ width: 40, height: 40, anchor: [20, 20], frames: 5, rate: 18, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 4;
		if (frame < 3) effect.draw(...puffs(6, 3 + share * 8, 3.6 - share * 2.4, "tnN", 0.2));
		for (let index = 0; index < 7; index++) {
			let [x, y] = around(index / 7, 7 + share * 10);
			effect.mark(
				sparkle([x, y + share * share * 5], 2.6 * (1.3 - share), index % 2 === 0 ? "y" : "w"),
			);
		}
	},
);

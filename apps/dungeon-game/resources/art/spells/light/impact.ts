/**
 * A flash where the ray lands. One of the animations of the magic of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { LIGHT, animate, around } from "../effect";

import { star } from "./star";

/** A flash where the ray lands. */
export const impact = animate(
	{ width: 36, height: 36, anchor: [18, 18], frames: 5, rate: 20, loops: false },
	LIGHT,
	(effect, frame) => {
		let share = frame / 4;
		effect.mark(
			ball(0, 0, 13 * (1 - share * 0.5), 13 * (1 - share * 0.5), share < 0.6 ? "g" : "d"),
		);
		if (frame < 3) effect.draw(...star([0, 0], 15 - frame * 3, "Y"));
		effect.mark(...star([0, 0], 12 - frame * 2.2, "w"));
		for (let index = 0; index < 8; index++) {
			let at = around((index + 0.5) / 8, 5 + share * 11);
			effect.mark(ball(...at, 1.2 - share * 0.6, 1.2 - share * 0.6, share > 0.6 ? "a" : "Y"));
		}
	},
);

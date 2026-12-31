/**
 * The floor that opens where a spike is about to rise. One of the animations of the magic of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { EARTH, animate, around, ring } from "../effect";

/** The floor that opens where a spike is about to rise. */
export const sign = animate(
	{ width: 34, height: 26, anchor: [17, 13], frames: 3, rate: 14, loops: false },
	EARTH,
	(effect, frame) => {
		let far = 7 + frame * 3;
		effect.mark(ball(0, 0, 13, 8, "D"), ring(14, 1.2, "g", 0.62, 7, frame / 21));
		for (let index = 0; index < 5; index++) {
			let turn = index / 5 + 0.06;
			effect.mark(
				limb([[0, 0], around(turn + 0.05, far * 0.55, 0.6), around(turn, far, 0.6)], 1.1, 0.4, "K"),
			);
		}
	},
);

/**
 * The other one: an open eye, brighter, with light that turns around it. One of the effects of the dragons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate, around, ring } from "../../../spells/effect";

import { LAID } from "./laid";
import { SIGNS } from "./signs-colors";

/** The other one: an open eye, brighter, with light that turns around it. */
export const signTrue = animate(LAID, SIGNS, (effect, frame) => {
	effect.mark(ball(0, 0, 19, 19, "D"));
	effect.mark(ring(19, 2, "g", 1, 6, frame / 24));
	effect.mark(
		limb(
			[
				[-11, 0],
				[-5, -5.6],
				[0, -7],
				[5, -5.6],
				[11, 0],
			],
			1.6,
			1.6,
			"g",
		),
	);
	effect.mark(
		limb(
			[
				[-11, 0],
				[-5, 5.6],
				[0, 7],
				[5, 5.6],
				[11, 0],
			],
			1.6,
			1.6,
			"g",
		),
	);
	effect.mark(ball(0, 0, 4, 4, "h"), ball(0, 0, 2, 2, "w"));
	for (let index = 0; index < 4; index++) {
		let [x, y] = around(index / 4 + frame / 16, 14.5);
		effect.mark(ball(x, y, 1.2, 1.2, "w"));
	}
});

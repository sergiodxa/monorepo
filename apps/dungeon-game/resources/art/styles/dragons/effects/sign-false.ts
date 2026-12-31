/**
 * One of the two signs that are the same: a closed eye with three rays. One of the effects of the dragons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate, ring } from "../../../spells/effect";

import { LAID } from "./laid";
import { SIGNS } from "./signs-colors";

/** One of the two signs that are the same: a closed eye with three rays. */
export const signFalse = animate(LAID, SIGNS, (effect, frame) => {
	effect.mark(ball(0, 0, 19, 19, "d"));
	effect.mark(ring(19, 1.6, frame % 2 === 0 ? "a" : "b"));
	effect.mark(
		limb(
			[
				[-10, -1],
				[-5, 3.4],
				[0, 4.6],
				[5, 3.4],
				[10, -1],
			],
			1.5,
			1.5,
			"a",
		),
	);
	for (let across of [-6, 0, 6]) {
		effect.mark(
			limb(
				[
					[across, 6 - Math.abs(across) * 0.3],
					[across * 1.4, 11],
				],
				1.3,
				0.9,
				"a",
			),
		);
	}
});

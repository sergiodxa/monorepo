/**
 * Drips from the shut gate while the water pushes behind it. One of the effects of the Temple.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { WATER } from "./water-colors";

/** Drips from the shut gate while the water pushes behind it. */
export const leak = animate(
	{ width: 40, height: 40, anchor: [20, 26], frames: 6, rate: 12, loops: true },
	WATER,
	(effect, frame) => {
		for (let index = 0; index < 5; index++) {
			let x = -9 + index * 4.6;
			let fall = ((frame + index * 2.3) % 6) / 6;
			effect.mark(
				limb(
					[
						[x, -15 + fall * 14],
						[x, -11 + fall * 14],
					],
					0.6,
					0.9,
					"w",
				),
			);
			if (fall > 0.7) effect.mark(ball(x, 2, 2.4, 1.2, "a"));
		}
	},
);

/**
 * The same piece along a column. One of the effects of the Garden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { BRIAR } from "./briar-colors";

/** The same piece along a column. */
export const briarY = animate(
	{ width: 10, height: 20, anchor: [5, 10], frames: 1, rate: 1, loops: true },
	BRIAR,
	(effect) => {
		effect.draw(
			limb(
				[
					[0.6, -8.6],
					[-1.2, -4],
					[0.8, 0],
					[-1, 4],
					[0.6, 8.6],
				],
				1.5,
				1.5,
				"bc",
			),
		);
		effect.mark(ball(-2.4, -4, 0.8, 0.8, "t"), ball(1.8, 3, 0.8, 0.8, "t"));
	},
);

/**
 * A piece of briar asleep on the floor, along a row. One of the effects of the Garden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { BRIAR } from "./briar-colors";

/** A piece of briar asleep on the floor, along a row. */
export const briarX = animate(
	{ width: 20, height: 10, anchor: [10, 5], frames: 1, rate: 1, loops: true },
	BRIAR,
	(effect) => {
		effect.draw(
			limb(
				[
					[-8.6, 0.6],
					[-4, -1.2],
					[0, 0.8],
					[4, -1],
					[8.6, 0.6],
				],
				1.5,
				1.5,
				"bc",
			),
		);
		effect.mark(ball(-4, -2.6, 0.8, 0.8, "t"), ball(4, 1, 0.8, 0.8, "t"));
	},
);

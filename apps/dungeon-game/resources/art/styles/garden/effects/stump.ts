/**
 * A stump by its foot, with the root of the briar around it. One of the effects of the Garden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, flat, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { BRIAR } from "./briar-colors";

/** A stump by its foot, with the root of the briar around it. */
export const stump = animate(
	{ width: 24, height: 22, anchor: [12, 16], frames: 1, rate: 1, loops: true },
	BRIAR,
	(effect) => {
		effect.mark(ball(0, 1.6, 9, 2.8, "s"));
		effect.draw(
			ball(-6, 0.6, 3, 1.8, "md"),
			ball(6, 0.8, 3, 1.8, "md"),
			flat(
				[
					[-6, -8],
					[6, -8],
					[7, 1.6],
					[-7, 1.6],
				],
				"m",
			),
			flat(
				[
					[2, -8],
					[6, -8],
					[7, 1.6],
					[3, 1.6],
				],
				"d",
			),
			ball(0, -8, 6, 2.6, "h"),
		);
		effect.mark(ball(0, -8, 3.2, 1.3, "m"), ball(0, -8, 1.6, 0.6, "h"));
		effect.draw(
			limb(
				[
					[-7, -1.6],
					[0, -3.4],
					[7, -5],
				],
				1.4,
				1.2,
				"ab",
			),
		);
	},
);

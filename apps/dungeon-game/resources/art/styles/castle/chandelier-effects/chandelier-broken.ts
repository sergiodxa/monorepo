/**
 * What is left of it: the ring bent on the floor, and candles that went out. One of the effects of the
 * chandeliers of the castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { GOLD } from "./colors";
import { drawRing } from "./draw-ring";

/** What is left of it: the ring bent on the floor, and candles that went out. */
export const chandelierBroken = animate(
	{ width: 56, height: 34, anchor: [28, 20], frames: 1, rate: 1, loops: true },
	GOLD,
	(effect) => {
		effect.mark(ball(0, 2, 20, 7, "D"));
		drawRing(effect, [-1, 0]);
		for (let [[x, y], [far, down]] of [
			[
				[-17, 4],
				[5, 1.6],
			],
			[
				[8, 6],
				[5, -1.4],
			],
			[
				[13, -4],
				[4, 2],
			],
		] as const)
			effect.draw(
				limb(
					[
						[x, y],
						[x + far, y + down],
					],
					1.4,
					1.4,
					"wW",
				),
			);
		effect.draw(
			limb(
				[
					[-6, -2],
					[-1, 2],
					[4, 0],
					[7, 3],
				],
				1,
				1,
				"bc",
			),
		);
	},
);

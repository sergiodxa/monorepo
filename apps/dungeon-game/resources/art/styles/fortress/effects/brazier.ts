/**
 * A bowl of coals on three iron legs, burning. One of the effects of the Fortress.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, flat, limb } from "../../../creatures/figure";
import { animate, flame } from "../../../spells/effect";

import { IRON } from "./colors";

/** A bowl of coals on three iron legs, burning. */
export const brazier = animate(
	{ width: 36, height: 60, anchor: [18, 52], frames: 4, rate: 8, loops: true },
	IRON,
	(effect, frame) => {
		for (let side of [-1, 1])
			effect.draw(
				limb(
					[
						[side * 6, -17],
						[side * 4, -9],
						[side * 9, 0],
					],
					1.7,
					1.5,
					"bc",
				),
			);
		effect.draw(
			limb(
				[
					[0, -16],
					[0, 3],
				],
				1.7,
				1.5,
				"ab",
			),
		);
		let lean = [-2, 1, 3, -1][frame]!;
		effect.draw(...flame([-5, -22], 5, lean, ["R", "r", "y", "y"]));
		effect.draw(...flame([5, -22], 4.6 + (frame % 2), -lean, ["R", "r", "y", "y"]));
		effect.draw(...flame([0, -21], 7 + (frame % 2) * 0.8, lean, ["R", "r", "y", "w"]));
		effect.draw(
			flat(
				[
					[-13, -23],
					[13, -23],
					[9, -14],
					[-9, -14],
				],
				"b",
			),
		);
		effect.mark(
			limb(
				[
					[-12, -22],
					[12, -22],
				],
				1,
				1,
				"a",
			),
			ball(5, -17, 4, 2, "c"),
		);
	},
);

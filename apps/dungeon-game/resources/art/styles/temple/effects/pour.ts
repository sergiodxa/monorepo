/**
 * The water that comes out under the raised gate, from its lintel to its foot. One of the effects of the
 * Temple.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, flat, limb } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

import { WATER } from "./water-colors";

/** The water that comes out under the raised gate, from its lintel to its foot. */
export const pour = animate(
	{ width: 48, height: 40, anchor: [24, 26], frames: 4, rate: 12, loops: true },
	WATER,
	(effect, frame) => {
		effect.mark(
			flat(
				[
					[-10, -17],
					[10, -17],
					[13, 2],
					[-13, 2],
				],
				"b",
			),
		);
		for (let index = 0; index < 9; index++) {
			let x = -10 + index * 2.5;
			let from = -17 + ((frame * 5 + scatter(index, 7) * 20) % 20);
			let to = Math.min(3, from + 7);
			effect.mark(
				limb(
					[
						[x, from],
						[x * 1.2, to],
					],
					0.9,
					0.6,
					index % 3 === 0 ? "w" : "a",
				),
			);
		}
		for (let index = 0; index < 8; index++) {
			let up = (scatter(index, 8) * 4 + frame) % 4;
			effect.mark(ball(-15 + index * 4.2, 3 - up * 1.2, 3 - up * 0.4, 2.2 - up * 0.3, "wa"));
		}
	},
);

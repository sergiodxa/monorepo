/**
 * A column of light comes down, narrow at first, and leaves whoever stands in it. One of the animations of the
 * magic of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { limb } from "../../creatures/figure";
import { LIGHT, animate, around, ring, scatter } from "../effect";

import { star } from "./star";

/** A column of light comes down, narrow at first, and leaves whoever stands in it. */
export const descent = animate(
	{ width: 64, height: 104, anchor: [32, 88], frames: 9, rate: 13, loops: false },
	LIGHT,
	(effect, frame) => {
		let share = frame / 8;
		let wide = 13 * Math.sin(Math.min(1, share * 0.9 + 0.12) * Math.PI);
		effect.mark(
			limb(
				[
					[0, -84],
					[0, 0],
				],
				wide * 0.7 + 1,
				wide + 1,
				"D",
			),
			limb(
				[
					[0, -84],
					[0, 0],
				],
				wide * 0.4 + 0.6,
				wide * 0.6 + 0.6,
				"g",
			),
			ring(8 + share * 18, 1.8 - share * 1.2, share > 0.7 ? "h" : "Y", 0.45),
			ring(4 + share * 12, 1, "y", 0.45, 8, share),
		);
		if (share < 0.7)
			effect.mark(
				limb(
					[
						[0, -84],
						[0, 0],
					],
					0.8,
					wide * 0.24 + 0.4,
					"w",
				),
			);
		for (let index = 0; index < 7; index++) {
			let [x, y] = around(index / 7 + 0.05, 8 + scatter(index, 60) * 12, 0.4);
			let life = (share * 1.4 + scatter(index, 61)) % 1;
			effect.mark(...star([x, y - life * 34], 3.4 * Math.sin(life * Math.PI), "w"));
		}
	},
);

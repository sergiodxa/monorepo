/**
 * A ray that flies to the right, by its head. One of the animations of the magic of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { LIGHT, animate } from "../effect";

import { star } from "./star";

/** A ray that flies to the right, by its head. */
export const flight = animate(
	{ width: 48, height: 14, anchor: [36, 7], frames: 3, rate: 20, loops: true },
	LIGHT,
	(effect, frame) => {
		let wide = [2.7, 3.2, 2.9][frame]!;
		effect.mark(
			limb(
				[
					[4, 0],
					[-35, 0],
				],
				wide + 1.6,
				0.6,
				"g",
			),
		);
		effect.draw(
			limb(
				[
					[6, 0],
					[-26, 0],
				],
				wide,
				0.5,
				"Y",
			),
		);
		effect.mark(
			limb(
				[
					[6, 0],
					[-20, 0],
				],
				wide * 0.55,
				0.4,
				"w",
			),
			...star([4, 0], frame === 1 ? 6.4 : 5, "w"),
			ball(-14 - frame * 5, frame % 2 === 0 ? -3.6 : 3.6, 0.7, 0.7, "y"),
			ball(-24 + frame * 4, frame % 2 === 0 ? 3.2 : -3.2, 0.6, 0.6, "Y"),
		);
	},
);

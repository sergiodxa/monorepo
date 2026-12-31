/**
 * The rock of a cyclops in the air, which turns and sheds the water of where he took it. One of the animations
 * of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { animate, around } from "../effect";

import { boulder } from "./boulder";
import { WET_STONE } from "./wet-stone";

/** The rock of a cyclops in the air, which turns and sheds the water of where he took it. */
export const rockFlight = animate(
	{ width: 40, height: 26, anchor: [26, 13], frames: 4, rate: 10, loops: true },
	WET_STONE,
	(effect, frame) => {
		effect.mark(ball(-9, -1, 4, 3, "g"), ball(-15 + frame, 2, 2.4, 1.8, "g"));
		effect.draw(...boulder([0, 0], 9.6, frame / 28));
		let [x, y] = around(frame / 4 + 0.1, 4);
		effect.mark(
			limb(
				[
					[x - 2, y - 2],
					[x, y],
					[x + 1, y + 3],
				],
				0.6,
				0.5,
				"K",
			),
			ball(-3.6, -5, 2, 0.9, "w"),
		);
		for (let index = 0; index < 3; index++) {
			let back = ((frame + index * 1.3) % 4) * 3.2;
			effect.draw(ball(-10 - back, (index - 1) * 5.4, 1.4, 1.2, "ij"));
		}
	},
);

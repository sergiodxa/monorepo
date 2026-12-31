/**
 * A cloud of dust a run leaves behind. One of the animations of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate } from "../effect";

import { METAL } from "./colors";

/** A cloud of dust a run leaves behind. */
export const dust = animate(
	{ width: 26, height: 22, anchor: [13, 14], frames: 5, rate: 15, loops: false },
	METAL,
	(effect, frame) => {
		let share = frame / 4;
		effect.mark(
			ball(-4 - share * 3, -share * 3, 4.6 * (1 - share * 0.6), 4 * (1 - share * 0.6), "uuU"),
			ball(4 + share * 3, -1 - share * 4, 4 * (1 - share * 0.5), 3.6 * (1 - share * 0.5), "uUU"),
			ball(0, 1 - share * 2, 3.6 * (1 - share * 0.6), 3 * (1 - share * 0.6), "u"),
		);
	},
);

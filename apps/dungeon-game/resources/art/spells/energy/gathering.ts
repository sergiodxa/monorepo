/**
 * The floor that lights up before the second wave of an overflow. One of the animations of the magic of
 * energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, ring } from "../effect";

import { arms } from "./arms";
import { ENERGY } from "./colors";

/** The floor that lights up before the second wave of an overflow. */
export const gathering = animate(
	{ width: 60, height: 60, anchor: [30, 30], frames: 6, rate: 11, loops: false },
	ENERGY,
	(effect, frame) => {
		let share = (frame + 1) / 6;
		let radius = 28 - share * 14;
		effect.mark(
			ball(0, 0, radius, radius, "D"),
			ring(radius, 1.6, "e", 1, 7, share * 0.4),
			...arms(7, { from: radius * 0.4, to: radius, curl: -0.12, width: 1.6 }, "E", share),
			ball(0, 0, 9 * share, 9 * share, "g"),
			ball(0, 0, 5 * share, 5 * share, "wie"),
		);
	},
);

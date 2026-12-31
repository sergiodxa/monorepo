/**
 * A being of energy that comes undone: it closes on itself, and leaves as threads. One of the animations of
 * the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball } from "../../creatures/figure";
import { animate, around } from "../effect";

import { arms } from "./arms";
import { ENERGY } from "./colors";
import { spark } from "./spark";

/** A being of energy that comes undone: it closes on itself, and leaves as threads. */
export const falls = animate(
	{ width: 60, height: 60, anchor: [30, 44], frames: 8, rate: 14, loops: false },
	ENERGY,
	(effect, frame) => {
		let share = frame / 7;
		let at =
			(shape: Shape): Shape =>
			(x, y) =>
				shape(x, y + 18);
		if (frame < 2)
			effect.mark(at(ball(0, 0, 12 - frame * 5, 15 - frame * 6, frame === 0 ? "g" : "wie")));
		effect.mark(
			...arms(
				6,
				{ from: 24 * share, to: 8 + 20 * Math.sqrt(share), curl: 0.2, width: 2.6 * (1.1 - share) },
				share < 0.6 ? "e" : "g",
				share * 0.4,
			).map(at),
		);
		for (let index = 0; index < 8; index++) {
			let [x, y] = around(index / 8, 6 + share * 18);
			effect.mark(
				...spark([x, y - 18 - share * 8], 3 * (1.1 - share), index % 2 === 0 ? "c" : "w"),
			);
		}
	},
);

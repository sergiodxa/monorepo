/**
 * A ring that opens where a wave meets somebody or a wall, with the notes it knocks out. One of the animations
 * of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, around, ring } from "../effect";

import { SOUND } from "./colors";
import { sparkle } from "./sparkle";

/** A ring that opens where a wave meets somebody or a wall, with the notes it knocks out. */
export const impact = animate(
	{ width: 52, height: 52, anchor: [26, 26], frames: 6, rate: 18, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 5;
		effect.mark(
			ring(5 + share * 18, 3 - share * 2, share > 0.6 ? "g" : "t"),
			ring(2 + share * 12, 2 - share * 1.2, share > 0.6 ? "G" : "y"),
		);
		if (frame < 2) effect.mark(ball(0, 0, 5 - frame * 1.6, 5 - frame * 1.6, "wi"));
		for (let index = 0; index < 4; index++) {
			let [x, y] = around(index / 4 + 0.125, 8 + share * 12);
			effect.mark(sparkle([x, y], 2.8 * (1.1 - share), index % 2 === 0 ? "y" : "w"));
		}
	},
);

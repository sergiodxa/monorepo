/**
 * Two bells of light that shake over somebody a ring has reached. One of the animations of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { animate } from "../effect";

import { SOUND } from "./colors";
import { sparkle } from "./sparkle";
import { wave } from "./wave";

/** The same shape somewhere else. */
function moved(shape: Shape, across: number, down: number): Shape {
	return (x, y) => shape(x - across, y - down);
}

/** Two bells of light that shake over somebody a ring has reached. */
export const rung = animate(
	{ width: 40, height: 44, anchor: [20, 32], frames: 5, rate: 18, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 4;
		for (let side of [-1, 1]) {
			let arc = (far: number, width: number, key: string): Shape =>
				moved(
					(x, y) => wave(0, 8 - share * 2, width, key)(x * side, y),
					side * (far + share * 7),
					-10,
				);
			effect.mark(arc(9, 2.6 - share * 1.8, share > 0.7 ? "g" : "t"), arc(5, 1.4, "y"));
		}
		if (frame < 2) effect.mark(sparkle([0, -22], 4 - frame, "w"));
	},
);

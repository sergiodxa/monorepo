/**
 * Lines of light join the stars of a llama over the floor, before it steps out of them. One of the animations
 * of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { animate, ring, scatter } from "../effect";

import { SOUND } from "./colors";
import { sparkle } from "./sparkle";
import { STARS } from "./stars";

/** Lines of light join the stars of a llama over the floor, before it steps out of them. */
export const rise = animate(
	{ width: 72, height: 76, anchor: [34, 60], frames: 10, rate: 13, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 9;
		effect.mark(ring(8 + share * 18, 1.8, share > 0.8 ? "g" : "t", 0.45));
		effect.mark(ball(0, 0, 20 * Math.min(1, share * 2), 9 * Math.min(1, share * 2), "G"));
		let shown = Math.ceil(Math.min(1, share * 1.6) * STARS.length);
		let gone = Math.max(0, share - 0.7) / 0.3;
		for (let index = 0; index < shown; index++) {
			let at = STARS[index]!;
			let next = STARS[index + 1];
			if (next !== undefined && index + 1 < shown && gone < 0.6)
				effect.mark(limb([at, next], 0.7, 0.7, "h"));
			let size = 3.6 * (1 - gone * 0.8) * (0.8 + scatter(index, frame) * 0.4);
			effect.mark(sparkle(at, size, index % 3 === 0 ? "y" : "w"));
		}
	},
);

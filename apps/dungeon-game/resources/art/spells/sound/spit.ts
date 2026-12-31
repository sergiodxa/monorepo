/**
 * A blob of spit full of stars, with the drops it leaves behind. One of the animations of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate } from "../effect";

import { SOUND } from "./colors";
import { sparkle } from "./sparkle";

/** A blob of spit full of stars, with the drops it leaves behind. */
export const spit = animate(
	{ width: 32, height: 20, anchor: [20, 10], frames: 4, rate: 14, loops: true },
	SOUND,
	(effect, frame) => {
		let wobble = [0, 0.7, 0, -0.7][frame]!;
		effect.draw(
			ball(-7, wobble, 2.4, 2.2, "ntN"),
			ball(-12, -wobble, 1.5, 1.4, "nN"),
			ball(0, 0, 5.4 + wobble * 0.6, 4.8 - wobble * 0.6, "tnN"),
		);
		effect.mark(
			ball(1.6, -1.8, 1.6, 1.2, "w"),
			sparkle([-2 + wobble, 1.2], 1.9, "y"),
			ball(2.6, 1.8, 0.6, 0.6, "i"),
		);
	},
);

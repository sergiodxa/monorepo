/**
 * A cloak of light that rises around the character and closes over their head. One of the animations of the
 * magic of illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate, ring, scatter } from "../effect";

import { ILLUSION } from "./colors";
import { glint } from "./glint";

/** A cloak of light that rises around the character and closes over their head. */
export const CLOAK: Animation = animate(
	{ frames: 9, rate: 15, loops: false, width: 44, height: 52, anchor: [22, 40] },
	ILLUSION,
	(effect, frame) => {
		let share = frame / 8;
		let top = share * 34;
		for (let fold = 0; fold < 3; fold++) {
			let height = Math.max(0, top - fold * 5);
			let band = ring(13 * (1 - (height / 36) ** 3) + 2, 1.5, fold === 0 ? "w" : "c", 0.4);
			if (share < 0.95) effect.mark((x, y) => band(x, y + height));
		}
		for (let spark = 0; spark < 8; spark++) {
			let climb = (share + scatter(spark, 1)) % 1;
			let x = (scatter(spark, 4) - 0.5) * 24;
			effect.mark(glint(x, -climb * 30, 3.4 * (1 - share * 0.6), spark % 2 === 0 ? "c" : "p"));
		}
	},
);

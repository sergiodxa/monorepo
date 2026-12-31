/**
 * The whirl that opens as a confusion lands. One of the animations of the magic of illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate, around, ring, scatter } from "../effect";

import { ILLUSION } from "./colors";
import { glint } from "./glint";
import { whirl } from "./whirl";

/** The whirl that opens as a confusion lands. */
export const TURNS: Animation = animate(
	{ frames: 11, rate: 16, loops: false, width: 100, height: 100, anchor: [50, 50] },
	ILLUSION,
	(effect, frame) => {
		let share = frame / 10;
		let wide = 46 * Math.min(1, 0.3 + share * 1.4);
		let isFading = share > 0.6;
		effect.mark(whirl(wide, 3, share * 1.6, isFading ? ["g", "D"] : ["p", "d"]));
		effect.mark(ring(wide, 1.8, isFading ? "g" : "P", 1, isFading ? 12 : 0, share));
		for (let spark = 0; spark < 10; spark++) {
			let [x, y] = around(spark / 10 - share * 0.4, wide * (0.35 + scatter(spark, 5) * 0.6));
			effect.mark(glint(x, y, 6 * (1 - share), spark % 2 === 0 ? "c" : "w"));
		}
	},
);

/**
 * The whirl that stays on the floor. One of the animations of the magic of illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate, around, ring, scatter } from "../effect";

import { ILLUSION } from "./colors";
import { glint } from "./glint";
import { whirl } from "./whirl";

/** The whirl that stays on the floor. */
export function staying(radius: number): Animation {
	let size = radius * 2 + 4;
	return animate(
		{ frames: 8, rate: 10, loops: true, width: size, height: size, anchor: [size / 2, size / 2] },
		ILLUSION,
		(effect, frame) => {
			effect.mark(
				whirl(radius, 4, frame / 8, ["d", "D"]),
				ring(radius, 1.2, "g", 1, 16, -frame / 128),
			);
			for (let spark = 0; spark < 7; spark++) {
				let [x, y] = around(scatter(spark, 1), radius * (0.2 + scatter(spark, 2) * 0.7));
				let shine = Math.abs(Math.sin(((frame + spark * 3) / 8) * Math.PI));
				effect.mark(glint(x, y, 4.5 * shine, spark % 2 === 0 ? "c" : "p"));
			}
		},
	);
}

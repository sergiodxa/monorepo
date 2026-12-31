/**
 * Pale fire that licks up around the feet of a foe that rose again, in a loop. One of the animations of the
 * magic of necromancy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { NECROMANCY, animate, around, flame, ring, scatter } from "../effect";

import { PALE } from "./pale";

/** Pale fire that licks up around the feet of a foe that rose again, in a loop. */
export const SOUL: Animation = animate(
	{ frames: 6, rate: 10, loops: true, width: 44, height: 40, anchor: [22, 32] },
	NECROMANCY,
	(effect, frame) => {
		let share = frame / 6;
		effect.mark(ring(12, 1.4, "S", 0.45, 9, share / 9));
		for (let tongue = 0; tongue < 6; tongue++) {
			let [x, y] = around(tongue / 6 + 0.04, 12, 0.45);
			let tall = 3 + Math.sin((share + scatter(tongue, 3)) * Math.PI * 2) * 1.8;
			effect.mark(...flame([x, y], tall, scatter(tongue, frame) * 2 - 1, PALE));
		}
		for (let spark = 0; spark < 3; spark++) {
			let up = (share + spark / 3) % 1;
			let x = (scatter(spark, 5) - 0.5) * 22;
			effect.mark(ball(x, -4 - up * 22, 1, 1, up > 0.6 ? "g" : "s"));
		}
	},
);

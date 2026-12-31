/**
 * Bolts fall one after another on the same place until somebody stands in it. One of the animations of the
 * magic of lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { ball, limb } from "../../creatures/figure";
import { LIGHTNING, animate, around, jagged, patch, rays, ring, scatter } from "../effect";

import { drawBolt } from "./draw-bolt";

/** Bolts fall one after another on the same place until somebody stands in it. */
export const descends = animate(
	{ width: 56, height: 104, anchor: [28, 90], frames: 9, rate: 14, loops: false },
	LIGHTNING,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(patch(6 + 8 * Math.min(1, share * 2), "D", "d"));
		effect.mark(ring(8 + share * 16, 1.6 - share, share > 0.6 ? "v" : "y", 0.5, 7, share));
		if (frame < 7 && frame % 2 === 0) {
			let from: Point = [(scatter(frame, 3) - 0.5) * 34, -86];
			drawBolt(effect, jagged(from, [0, 0], 7, 6, 60 + frame), 1.5);
			effect.draw(...rays(7, 0, 11, 1.6, "y", frame / 9), ball(0, 0, 5, 3.4, "y"));
			effect.mark(ball(0, 0, 3.4, 2.2, "w"));
		}
		for (let index = 0; index < 5; index++) {
			let [x, y] = around(index / 5 + share * 0.4, 12, 0.5);
			let joints = jagged([x, y], [x * 0.8, y - 16 * (1 - share)], 3, 3, frame * 2 + index);
			effect.mark(limb(joints, 0.6, 0.3, share > 0.7 ? "v" : "y"));
		}
	},
);

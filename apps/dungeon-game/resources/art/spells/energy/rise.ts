/**
 * Threads of light that wind up from the floor into a body. One of the animations of the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { ball, curve, limb } from "../../creatures/figure";
import { animate, ring } from "../effect";

import { ENERGY } from "./colors";
import { spark } from "./spark";

/** Threads of light that wind up from the floor into a body. */
export const rise = animate(
	{ width: 60, height: 76, anchor: [30, 60], frames: 9, rate: 12, loops: false },
	ENERGY,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 0.95 + 0.08) * Math.PI);
		effect.mark(
			ball(0, 0, 24 * Math.min(1, share * 2 + 0.2), 11 * Math.min(1, share * 2 + 0.2), "D"),
			ring(24, 1.6, share > 0.75 ? "g" : "e", 0.46, 7, share * 0.5),
			ring(16, 1.2, share > 0.75 ? "g" : "E", 0.46, 5, -share * 0.5),
		);
		for (let thread = 0; thread < 3; thread++) {
			let places = Array.from({ length: 9 }, (_, index): Point => {
				let up = index / 8;
				let angle = (thread / 3 + up * 0.9 + share * 1.2) * Math.PI * 2;
				let wide = 17 * (1 - up * 0.75) * (1 - share * 0.4);
				return [
					Math.cos(angle) * wide,
					Math.sin(angle) * wide * 0.4 - up * 42 * Math.min(1, share * 1.8),
				];
			});
			effect.mark(
				limb(curve(places), 2.4 * open + 0.3, 0.5, "E"),
				limb(curve(places), 1.1 * open + 0.2, 0.3, thread === 0 ? "c" : "w"),
			);
		}
		if (share > 0.3) effect.mark(...spark([0, -26], 11 * open, "w"));
	},
);

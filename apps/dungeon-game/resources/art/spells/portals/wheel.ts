/**
 * Two arrows that chase each other around whoever has changed places, one of each color. One of the animations
 * of the magic of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { animate, around, patch, scatter } from "../effect";

import { PORTAL } from "./colors";

/** Two arrows that chase each other around whoever has changed places, one of each color. */
export const wheel: Animation = animate(
	{ width: 64, height: 54, anchor: [32, 36], frames: 8, rate: 16, loops: false },
	PORTAL,
	(effect, frame) => {
		let share = frame / 7;
		let far = 12 + share * 11;
		let fades = share > 0.7;
		effect.mark(patch(far * 0.9, "D", "d"));
		for (let half of [0, 1]) {
			let start = half / 2 + share * 0.9;
			let sweep = Array.from({ length: 8 }, (_, step): Point =>
				around(start + step * 0.05, far, 0.5),
			);
			let [tip, before] = [around(start + 0.43, far, 0.5), sweep.at(-1)!];
			let tones = half === 0 ? "bB" : "yY";
			let width = 2.2 * (1.15 - share);
			if (fades) {
				effect.mark(limb(sweep, 0.3, width, half === 0 ? "g" : "G"));
				continue;
			}
			effect.draw(limb(sweep, 0.4, width, tones), limb([before, tip], width * 1.9, 0.3, tones));
		}
		for (let spark = 0; spark < 10; spark++) {
			let [x, y] = around(spark / 10 + share * 0.4, far * 0.7, 0.5);
			let up = 26 * share * scatter(spark, 71);
			let grown = 1.2 * (1.1 - share);
			effect.mark(ball(x, y - up, grown, grown, spark % 2 === 0 ? "b" : "y"));
		}
	},
);

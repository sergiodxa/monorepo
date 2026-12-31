/**
 * Loops of silk that close around whoever is caught, from the floor up. One of the animations of the magic of
 * threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { animate, around } from "../effect";

import { THREAD } from "./colors";

/** Loops of silk that close around whoever is caught, from the floor up. */
export const wraps: Animation = animate(
	{ width: 40, height: 44, anchor: [20, 30], frames: 6, rate: 18, loops: false },
	THREAD,
	(effect, frame) => {
		let share = frame / 5;
		for (let loop = 0; loop < 4; loop++) {
			let isIn = share * 5 >= loop;
			if (!isIn) continue;
			let wide = 9 + 8 * Math.max(0, 1 - (share * 5 - loop) / 2);
			let up = 2 - loop * 6;
			let start = share * 1.4 + loop * 0.3;
			let turns = Array.from({ length: 9 }, (_, index): Point => {
				let [x, y] = around(start + (index / 8) * 0.8, wide, 0.34);
				return [x, y + up];
			});
			effect.draw(limb(turns, 0.4, 1, loop % 2 === 0 ? "w" : "i"));
		}
		for (let index = 0; index < 6; index++) {
			let [x, y] = around(index / 6 + 0.1, 6 + share * 13, 0.8);
			effect.mark(ball(x, y - 8, 1.3 * (1.1 - share), 1.3 * (1.1 - share), "y"));
		}
	},
);

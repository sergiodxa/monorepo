/**
 * The giant spider coming undone: loops of thread that open and fall where it stood. One of the animations of
 * the magic of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { limb } from "../../creatures/figure";
import { animate, around, patch, scatter } from "../effect";

import { THREAD } from "./colors";

/** The giant spider coming undone: loops of thread that open and fall where it stood. */
export const unravels: Animation = animate(
	{ width: 68, height: 60, anchor: [34, 42], frames: 9, rate: 13, loops: false },
	THREAD,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(patch(15, "D", "D"));
		for (let index = 0; index < 9; index++) {
			let [x, y] = around(index / 9, 5 + share * 17, 0.55);
			let high = 24 * scatter(index, 31) * (1 - share) ** 1.4;
			let wide = 6.5 * (1.15 - share * 0.6);
			let at: Point = [x, y - high];
			let start = scatter(index, 32) + share * 0.7;
			let loop = Array.from({ length: 7 }, (_, step): Point => {
				let [dx, dy] = around(start + (step / 6) * 0.8, wide, 0.6);
				return [at[0] + dx, at[1] + dy];
			});
			let width = 1.1 * (1.1 - share * 0.7);
			if (share < 0.7) effect.draw(limb(loop, width, width, index % 3 === 0 ? "y" : "w"));
			else effect.mark(limb(loop, width, width, index % 3 === 0 ? "G" : "h"));
		}
	},
);

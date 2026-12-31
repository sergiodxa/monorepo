/**
 * The web the giant spider comes down from: it opens on the floor and its threads go up. One of the animations
 * of the magic of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { animate, around, patch } from "../effect";

import { THREAD } from "./colors";
import { hangs } from "./hangs";

/** The web the giant spider comes down from: it opens on the floor and its threads go up. */
export const rises: Animation = animate(
	{ width: 76, height: 78, anchor: [38, 50], frames: 9, rate: 12, loops: false },
	THREAD,
	(effect, frame) => {
		let share = frame / 8;
		let far = 24 * Math.min(1, 0.35 + share * 1.4);
		let fades = share > 0.75;
		effect.mark(patch(far, fades ? "D" : "d", "D"));
		for (let spoke = 0; spoke < 10; spoke++) {
			let end = around(spoke / 10, far, 0.62);
			effect.mark(limb([[0, 0], end], 0.5, 0.5, fades ? "g" : "i"));
			for (let circle of [0.4, 0.7, 0.98]) {
				let from = around(spoke / 10, far * circle, 0.62);
				let to = around((spoke + 1) / 10, far * circle, 0.62);
				let woven = circle > 0.9 ? "y" : "b";
				effect.mark(hangs(from, to, 0.92, 0.5, fades ? "g" : woven));
			}
		}
		let up = 46 * Math.max(0, 1 - share * 1.1);
		for (let index = 0; index < 6; index++) {
			let [x, y] = around(index / 6 + 0.08, 9 + index, 0.5);
			if (up > 2)
				effect.mark(
					limb(
						[
							[x, y - up],
							[x * 0.9, y],
						],
						0.4,
						0.6,
						"w",
					),
				);
			let [far2, down] = around(index / 6, 8 + share * 22, 0.6);
			effect.mark(ball(far2, down - 6 * Math.sin(share * Math.PI), 1.1, 1.1, "y"));
		}
	},
);

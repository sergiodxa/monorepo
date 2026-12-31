/**
 * A stitch where a thread touches a foe: two crossed threads that pull tight, and sparks of gold. One of the
 * animations of the magic of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { animate, around } from "../effect";

import { THREAD } from "./colors";

/** A stitch where a thread touches a foe: two crossed threads that pull tight, and sparks of gold. */
export function stitch(size: number): Animation {
	let side = size * 2 + 8;
	return animate(
		{ width: side, height: side, anchor: [side / 2, side / 2], frames: 5, rate: 18, loops: false },
		THREAD,
		(effect, frame) => {
			let share = frame / 4;
			let long = size * (1 - share * 0.55);
			for (let turn of [0.125, 0.375]) {
				let [from, to] = [around(turn, long), around(turn + 0.5, long)];
				effect.draw(limb([from, to], 1.3 - share * 0.6, 1.3 - share * 0.6, "w"));
			}
			if (frame < 3) effect.mark(ball(0, 0, 3.4 - frame, 3.4 - frame, "wy"));
			for (let index = 0; index < 8; index++) {
				let [x, y] = around((index + 0.5) / 8, size * (0.35 + share * 0.75));
				let grown = 1.2 * (1.15 - share);
				effect.mark(ball(x, y, grown, grown, index % 2 === 0 ? "y" : "i"));
			}
		},
	);
}

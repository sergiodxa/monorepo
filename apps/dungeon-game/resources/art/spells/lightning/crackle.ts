/**
 * A burst of sparks around what lightning touched. One of the animations of the magic of lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { LIGHTNING, animate, around, jagged, rays } from "../effect";

/** A burst of sparks around what lightning touched. */
export function crackle(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 10);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		LIGHTNING,
		(effect, frame) => {
			let share = frame / (frames - 1);
			if (frame === 0) {
				effect.draw(
					...rays(8, 0, radius * 0.9, radius * 0.15, "y"),
					ball(0, 0, radius * 0.45, radius * 0.45, "y"),
				);
				effect.mark(
					ball(0, 0, radius * 0.34, radius * 0.34, "w"),
					...rays(8, 0, radius * 0.6, radius * 0.07, "w"),
				);
				return;
			}
			for (let index = 0; index < 6; index++) {
				let turn = (index + 0.4 + frame * 0.21) / 6;
				let [from, to] = [
					around(turn, radius * share * 0.62),
					around(turn + 0.03, radius * (0.72 + share * 0.28)),
				];
				let joints = jagged(from, to, 3, radius * 0.17, frame + index);
				effect.draw(limb(joints, 1.2 - share * 0.5, 0.6, share > 0.8 ? "v" : "y"));
				if (share < 0.8) effect.mark(limb(joints, 0.5, 0.3, "w"));
			}
			if (share < 0.6) effect.mark(ball(0, 0, radius * 0.24, radius * 0.24, "w"));
		},
	);
}

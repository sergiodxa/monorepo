/**
 * A gust that opens from the middle to all sides. One of the animations of the magic of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { curve, limb } from "../../creatures/figure";
import { WIND, animate, around, ring } from "../effect";

import { carried } from "./carried";

/** A gust that opens from the middle to all sides. */
export function gale360(radius: number, frames: number): Animation {
	let size = radius * 2 + 12;
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate: 18, loops: false },
		WIND,
		(effect, frame) => {
			let share = (frame + 1) / frames;
			let far = radius * (0.3 + share * 0.7);
			effect.mark(ring(far, 5 * (1 - share) + 1, share > 0.7 ? "h" : "i"));
			for (let index = 0; index < 9; index++) {
				let turn = index / 9 + share * 0.2;
				let curl = curve([
					around(turn - 0.09, far * 0.62),
					around(turn, far * 0.88),
					around(turn + 0.08, far * 0.9),
				]);
				if (share < 0.7) effect.draw(limb(curl, 2.2 - share, 0.5, "j"));
				effect.mark(limb(curl, 1.4 - share * 0.8, 0.3, share > 0.7 ? "h" : "w"));
			}
			effect.mark(...carried(far, 8, share, 0.6));
		},
	);
}

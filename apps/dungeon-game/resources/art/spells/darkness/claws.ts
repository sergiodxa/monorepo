/**
 * Three cuts of a claw across whoever it was for. One of the animations of the magic of darkness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { curve, limb } from "../../creatures/figure";
import { DARKNESS, animate } from "../effect";

/** Three cuts of a claw across whoever it was for. */
export const claws = animate(
	{ width: 36, height: 36, anchor: [18, 18], frames: 5, rate: 20, loops: false },
	DARKNESS,
	(effect, frame) => {
		let share = frame / 4;
		for (let index of [-1, 0, 1]) {
			let line = curve([
				[-9 + index * 5, -11],
				[index * 5 + 1.5, 0],
				[4 + index * 5, 11],
			]);
			let wide = 2.2 * (1 - share) + 0.3;
			if (frame < 3) effect.draw(limb(line, 0.4, wide, "p"));
			effect.mark(limb(line, 0.3, wide * 0.5, share > 0.6 ? "g" : "w"));
		}
	},
);

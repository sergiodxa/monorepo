/**
 * The floor catches fire in a circle, and a column of flames stands up in its middle. One of the animations of
 * the magic of fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FIRE, animate, around, flame, ring, scatter } from "../effect";

import { FLAME } from "./flame";

/** The floor catches fire in a circle, and a column of flames stands up in its middle. */
export const kindles = animate(
	{ width: 60, height: 66, anchor: [30, 50], frames: 9, rate: 12, loops: false },
	FIRE,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		let wide = 8 + 14 * Math.min(1, share * 2);
		effect.mark(ring(wide, 2, share > 0.7 ? "R" : "f", 0.45, share > 0.5 ? 9 : 0, share));
		if (open < 0.1) return;
		effect.mark((x, y) => (Math.hypot(x, y / 0.45) < wide * open * 0.8 ? "d" : null));
		for (let index = 0; index < 9; index++) {
			let [x, y] = around(index / 9 + 0.05, wide * 0.8, 0.45);
			let size = (2.6 + scatter(index, frame) * 2.4) * open;
			effect.draw(...flame([x, y], size, scatter(index, frame + 9) * 3 - 1.5, FLAME));
		}
		effect.draw(...flame([0, 3], 8.5 * open, [2, -1, -2, 1][frame % 4]!, FLAME));
	},
);

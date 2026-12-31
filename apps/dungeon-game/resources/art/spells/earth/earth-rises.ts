/**
 * The ground opens for a golem: a crack that lets stones and pale light out. One of the animations of the
 * magic of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { EARTH, animate, around, patch, ring, scatter } from "../effect";

/** The ground opens for a golem: a crack that lets stones and pale light out. */
export const EARTH_RISES: Animation = animate(
	{ frames: 9, rate: 12, loops: false, width: 72, height: 60, anchor: [36, 42] },
	EARTH,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		effect.mark(patch(8 + 18 * Math.min(1, share * 2), "D", "d"));
		effect.mark(ring(12 + share * 16, 2, share > 0.6 ? "g" : "h", 0.45, 9, share));
		for (let stone = 0; stone < 9; stone++) {
			let [x, y] = around(stone / 9, 22 * Math.min(1, 0.4 + share), 0.45);
			let size = (1.6 + scatter(stone, 1) * 2) * Math.max(0.3, open);
			effect.draw(ball(x, y - open * 14 * scatter(stone, 2), size, size, "erR"));
		}
	},
);

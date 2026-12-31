/**
 * The pale fire that leaves a raised foe as it falls: it climbs in a column, thins out and is gone. One of the
 * animations of the magic of necromancy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { NECROMANCY, animate, flame, ring, scatter } from "../effect";

import { PALE } from "./pale";

/** The pale fire that leaves a raised foe as it falls: it climbs in a column, thins out and is gone. */
export const LEAVING: Animation = animate(
	{ frames: 9, rate: 13, loops: false, width: 48, height: 64, anchor: [24, 52] },
	NECROMANCY,
	(effect, frame) => {
		let share = frame / 8;
		let wide = 9 * (1 - share * 0.7);
		effect.mark(ring(8 + share * 10, 1.6, share > 0.6 ? "g" : "s", 0.45, share > 0.4 ? 9 : 0));
		for (let tongue = 0; tongue < 6; tongue++) {
			let x = (scatter(tongue, 1) - 0.5) * 2 * wide;
			let y = -6 - share * (18 + scatter(tongue, 2) * 16);
			let tall = 9 * (1 - share) + 1.5;
			effect.mark(...flame([x, y], tall, scatter(tongue, frame) * 2 - 1, PALE));
		}
		for (let ash = 0; ash < 8; ash++) {
			if (share > 0.7 && ash % 2 === frame % 2) continue;
			let x = (scatter(ash, 4) - 0.5) * 34 * Math.min(1, share * 1.6);
			let y = -14 * (1 - Math.min(1, share * 1.8)) * scatter(ash, 6) + scatter(ash, 7) * 4;
			effect.mark(ball(x, y, 1.3, 1, ash % 2 === 0 ? "K" : "S"));
		}
	},
);

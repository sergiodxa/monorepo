/**
 * What is left of a cyclops as he goes: he falls apart in water, and the pool closes. One of the animations of
 * the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, puffs, ring } from "../effect";

import { spray } from "./spray";
import { WET_STONE } from "./wet-stone";

/** What is left of a cyclops as he goes: he falls apart in water, and the pool closes. */
export const sinks = animate(
	{ width: 84, height: 84, anchor: [42, 60], frames: 9, rate: 13, loops: false },
	WET_STONE,
	(effect, frame) => {
		let share = frame / 8;
		let pool = Math.min(1, 0.5 + share);
		effect.mark(
			ball(0, 0, 32 * pool, 18 * pool, share > 0.7 ? "D" : "d"),
			ring(32 * pool, 1.6, "g", 0.56),
		);
		if (share < 0.7) {
			let left = 1 - share / 0.7;
			effect.draw(
				ball(0, -14 * left, 15 * (0.7 + left * 0.3), 20 * left + 2, "ijJ"),
				...puffs(7, 13 + share * 8, 5.4 * (0.5 + left), "wij"),
			);
		}
		effect.draw(...spray(16, 36, 26, share, 105));
	},
);

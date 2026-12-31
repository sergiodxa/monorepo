/**
 * The rock of a cyclops where it breaks. One of the animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, puffs, ring } from "../effect";

import { boulder } from "./boulder";
import { shards } from "./shards";
import { spray } from "./spray";
import { WET_STONE } from "./wet-stone";

/** The rock of a cyclops where it breaks. */
export const rockBreaks = animate(
	{ width: 48, height: 48, anchor: [24, 24], frames: 6, rate: 16, loops: false },
	WET_STONE,
	(effect, frame) => {
		let share = frame / 5;
		if (frame === 0) {
			effect.draw(...puffs(7, 8, 6, "wij"), ...boulder([0, 0], 9, 0.1));
			return;
		}
		effect.mark(ring(10 + share * 12, 2.4 * (1 - share) + 0.6, share > 0.6 ? "g" : "h", 0.7));
		effect.draw(...spray(9, 19, 9, share, 90));
		effect.draw(...shards(8, 19, share, 92));
	},
);

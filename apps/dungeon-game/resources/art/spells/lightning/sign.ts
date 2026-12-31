/**
 * The place a bolt is about to land on. One of the animations of the magic of lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { LIGHTNING, animate, patch, ring } from "../effect";

/** The place a bolt is about to land on. */
export const sign = animate(
	{ width: 34, height: 34, anchor: [17, 17], frames: 3, rate: 3 / 0.22, loops: false },
	LIGHTNING,
	(effect, frame) => {
		effect.mark(
			patch(14, "D", "d"),
			ring(14 - frame * 3, 1.5, "y", 1, 6, frame / 12),
			ball(0, 0, 1 + frame, 1 + frame, "w"),
		);
	},
);

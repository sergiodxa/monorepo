/**
 * An arrow that lands: a spark of pale fire that opens and splinters that fly back from it. One of the
 * animations of the magic of necromancy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { NECROMANCY, animate, rays } from "../effect";

/** An arrow that lands: a spark of pale fire that opens and splinters that fly back from it. */
export const LANDING: Animation = animate(
	{ frames: 4, rate: 16, loops: false, width: 22, height: 20, anchor: [11, 10] },
	NECROMANCY,
	(effect, frame) => {
		let share = (frame + 1) / 4;
		if (frame < 2) effect.mark(ball(0, 0, 3.2 - frame, 3.2 - frame, frame === 0 ? "w" : "h"));
		effect.mark(...rays(5, 2 + share * 4, 4 + share * 5, 1.1, share > 0.6 ? "g" : "s", 0.2));
	},
);

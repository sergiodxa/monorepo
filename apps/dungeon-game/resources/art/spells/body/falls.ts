/**
 * A star that goes back up. One of the animations of the magic of the body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { animate, puffs } from "../effect";

import { BODY } from "./colors";
import { star } from "./star";

/** A star that goes back up. */
export const falls = animate(
	{ width: 56, height: 92, anchor: [28, 78], frames: 9, rate: 13, loops: false },
	BODY,
	(effect, frame) => {
		let share = frame / 8;
		if (frame < 3) effect.mark(ball(0, -12, 9 - frame * 2, 13 - frame * 3, "h"));
		effect.mark(...puffs(6, 6 + share * 14, 3.4 * (1.1 - share), "hg", 0.2));
		if (frame === 0) return;
		let y = -14 - share * share * 54;
		let size = 7.5 * (1 - share * 0.6);
		effect.mark(
			limb(
				[
					[0, y],
					[0, y + 6 + share * 16],
				],
				2.4 * (1.2 - share),
				0.3,
				"h",
			),
		);
		effect.draw(star([0, y], size, "y", share * 0.4));
		effect.mark(star([0, y], size * 0.5, "w", share * 0.4));
	},
);

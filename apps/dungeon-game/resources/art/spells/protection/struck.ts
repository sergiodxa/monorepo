/**
 * What a shield does as something hits it. One of the animations of the magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, rays, ring } from "../effect";

import { PROTECTION } from "./colors";
import { sparks } from "./sparks";

/** What a shield does as something hits it. */
export const struck = animate(
	{ width: 44, height: 44, anchor: [22, 22], frames: 5, rate: 20, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 5;
		if (frame < 2) effect.mark(...rays(8, 2, 16 - frame * 3, 2, "w", 0.35));
		effect.mark(ring(6 + share * 13, 2.4 - share * 1.8, share > 0.6 ? "g" : "y", 0.94));
		effect.mark(...sparks(9, 19, share, 113));
	},
);

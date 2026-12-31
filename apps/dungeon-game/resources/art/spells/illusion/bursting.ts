/**
 * A burst of rose light as wide as the place it hurts. One of the animations of the magic of illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, puffs, rays, ring } from "../effect";

import { ILLUSION } from "./colors";

/** A burst of rose light as wide as the place it hurts. */
export function bursting(radius: number): Animation {
	let size = Math.ceil(radius * 2.3 + 8);
	return animate(
		{ frames: 7, rate: 15, loops: false, width: size, height: size, anchor: [size / 2, size / 2] },
		ILLUSION,
		(effect, frame) => {
			let share = (frame + 1) / 7;
			let wide = radius * Math.min(1, 0.35 + share * 0.8);
			if (share < 0.75) {
				effect.draw(
					...puffs(9, wide * 0.68, radius * 0.26 * (1.1 - share * 0.6), "pPV", share * 0.3),
				);
				effect.mark(ball(0, 0, wide * 0.5 * (1 - share), wide * 0.5 * (1 - share), "h"));
			}
			effect.mark(ring(wide, 1.8, share > 0.7 ? "g" : "c", 1, share > 0.5 ? 10 : 0, share * 0.4));
			if (frame === 0) effect.mark(...rays(7, 0, wide, 1.6, "w", 0.3));
		},
	);
}

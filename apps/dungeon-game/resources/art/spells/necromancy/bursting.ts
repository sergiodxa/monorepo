/**
 * Darkness that opens where a dart lands, as wide as the place it hurts. One of the animations of the magic of
 * necromancy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { DARKNESS, animate, puffs, rays, ring } from "../effect";

/** Darkness that opens where a dart lands, as wide as the place it hurts. */
export function bursting(radius: number, frames: number): Animation {
	let size = Math.ceil(radius * 2.3 + 8);
	return animate(
		{ frames, rate: 15, loops: false, width: size, height: size, anchor: [size / 2, size / 2] },
		DARKNESS,
		(effect, frame) => {
			let share = (frame + 1) / frames;
			let wide = radius * Math.min(1, 0.35 + share * 0.8);
			if (share < 0.75) {
				let puff = radius * 0.28 * (1.1 - share * 0.6);
				effect.draw(...puffs(8, wide * 0.68, puff, "PVK", share * 0.3));
				effect.mark(ball(0, 0, wide * 0.5 * (1 - share), wide * 0.5 * (1 - share), "p"));
			}
			effect.mark(ring(wide, 1.8, share > 0.7 ? "g" : "p", 1, share > 0.5 ? 10 : 0, share * 0.4));
			if (frame === 0) effect.mark(...rays(6, 0, wide, 1.4, "w", 0.3));
		},
	);
}

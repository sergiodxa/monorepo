/**
 * Pale fire that bursts out of the ground around a point, as wide as the place it hurts. One of the animations
 * of the magic of necromancy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { NECROMANCY, animate, around, flame, rays, ring, scatter } from "../effect";

import { PALE } from "./pale";

/** Pale fire that bursts out of the ground around a point, as wide as the place it hurts. */
export function erupting(radius: number): Animation {
	let size = Math.ceil(radius * 2.3 + 12);
	return animate(
		{ frames: 7, rate: 15, loops: false, width: size, height: size, anchor: [size / 2, size / 2] },
		NECROMANCY,
		(effect, frame) => {
			let share = (frame + 1) / 7;
			let wide = radius * Math.min(1, 0.4 + share * 0.75);
			effect.mark(ring(wide, 2, share > 0.7 ? "g" : "h", 1, share > 0.5 ? 11 : 0, share * 0.2));
			if (share > 0.85) return;
			for (let tongue = 0; tongue < 9; tongue++) {
				let [x, y] = around(tongue / 9 + share * 0.1, wide * 0.7, 1);
				let tall = radius * 0.28 * (1 - share * 0.8) + 1.5;
				effect.mark(...flame([x, y], tall, scatter(tongue, frame) * 2 - 1, PALE));
			}
			if (frame < 2) effect.mark(...rays(7, 2, wide, 1.6, "w", 0.2));
		},
	);
}

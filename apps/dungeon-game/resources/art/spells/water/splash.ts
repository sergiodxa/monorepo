/**
 * Water that falls on something: a crown that opens, its ring on the floor and its drops. One of the
 * animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { WATER, animate, puffs, ring } from "../effect";

import { DEEP } from "./deep";
import { spray } from "./spray";

/** Water that falls on something: a crown that opens, its ring on the floor and its drops. */
export function splash(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 12);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		WATER,
		(effect, frame) => {
			let share = frame / (frames - 1);
			if (frame === 0) {
				effect.draw(
					...puffs(6, radius * 0.4, radius * 0.3, DEEP),
					ball(0, 0, radius * 0.42, radius * 0.4, "wij"),
				);
				return;
			}
			effect.mark(
				ring(radius * (0.45 + share * 0.55), 3 * (1 - share) + 0.8, share > 0.6 ? "g" : "h"),
			);
			if (share < 0.75)
				effect.draw(...puffs(8, radius * (0.3 + share * 0.45), radius * 0.24 * (1 - share), "wij"));
			effect.draw(...spray(radius > 16 ? 13 : 8, radius, radius * 0.4, share, 70));
		},
	);
}

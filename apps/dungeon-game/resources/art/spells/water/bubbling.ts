/**
 * Floor about to burst: a pool that spreads, with bubbles that swell and pop, faster and faster. One of the
 * animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { WATER, animate, around, ring, scatter } from "../effect";

/** Floor about to burst: a pool that spreads, with bubbles that swell and pop, faster and faster. */
export function bubbling(radius: number): Animation {
	let [width, height] = [radius * 2 + 8, Math.ceil(radius * 1.5 + 14)];
	let anchor = [width / 2, height / 2 + 3] as const;
	return animate(
		{ width, height, anchor, frames: 9, rate: 12, loops: false },
		WATER,
		(effect, frame) => {
			let share = frame / 8;
			let spread = 0.45 + share * 0.55;
			effect.mark(
				ball(0, 0, radius * spread, radius * spread * 0.66, "D"),
				ball(0, 0, radius * spread * 0.72, radius * spread * 0.47, "d"),
				ring(radius, 1.2, "g", 0.66, 11, frame / 60),
				ring(radius * (1 - share * 0.75), 1.2, "h", 0.66),
			);
			for (let index = 0; index < 9; index++) {
				let beat = (share * 2.4 + scatter(index, 60)) % 1;
				let [x, y] = around(
					index * 0.382,
					radius * spread * 0.72 * Math.sqrt(scatter(index, 61)),
					0.62,
				);
				let size = (1 + scatter(index, 62) * 1.6) * (0.5 + share) * beat;
				if (beat > 0.86) effect.mark(ring(size + 1, 0.6, "w"));
				else effect.draw(ball(x, y - size, size, size, "wij"));
			}
			effect.draw(ball(0, -share * 2, 3 + share * 4, 1 + share * 4, "wij"));
		},
	);
}

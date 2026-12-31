/**
 * A blow that lands: a star with uneven points, its ring, and what flies from it. One of the animations of the
 * magic of the body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { flat } from "../../creatures/figure";
import { animate, around, puffs, ring, scatter } from "../effect";

import { BODY } from "./colors";

/** A blow that lands: a star with uneven points, its ring, and what flies from it. */
export const impact = animate(
	{ width: 52, height: 52, anchor: [26, 26], frames: 6, rate: 18, loops: false },
	BODY,
	(effect, frame) => {
		let share = frame / 5;
		if (share > 0.2) effect.mark(ring(9 + share * 14, 2.4 - share * 1.6, share > 0.6 ? "g" : "r"));
		if (frame < 4) {
			let star = (size: number, key: string): Shape =>
				flat(
					Array.from({ length: 16 }, (_, index) => {
						let far = index % 2 === 0 ? 0.8 + scatter(index, 13) * 0.35 : 0.45;
						return around(index / 16 + frame * 0.01, far * size);
					}),
					key,
				);
			let size = [11, 17, 14, 8][frame]!;
			effect.draw(star(size, "r"));
			effect.mark(star(size * 0.74, "y"), star(size * 0.46, "w"));
		}
		if (share > 0.3) effect.mark(...puffs(7, 12 + share * 9, 2.6 * (1.15 - share), "hg", share));
	},
);

/**
 * Stars that turn over the head of whoever is stunned, the near ones larger.
 * It comes in the width of a person and in the one of a boss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, flat } from "../../creatures/figure";
import { animate, around, LIGHTNING } from "../effect";

import type { MarkAnimation } from "./mark";

/** Stars that turn over the head of whoever is stunned, the near ones larger. */
export function stunned(width: number): MarkAnimation {
	let half = width / 2;
	let tall = Math.round(width * 0.5);
	let size = {
		width: width + 16,
		height: tall + 12,
		anchor: [half + 8, tall + 6] as const,
		loops: true,
	};
	return {
		over: true,
		...animate({ ...size, frames: 6, rate: 10 }, LIGHTNING, (effect, frame) => {
			let stars = [0, 1, 2]
				.map((star) => around((star + frame / 6) / 3, half + 1, 0.34))
				.sort((one, other) => one[1] - other[1]);
			for (let [x, y] of stars) {
				let size = (y < -0.5 ? 1.9 : 3) * (width > 16 ? 1.5 : 1);
				let points = Array.from({ length: 10 }, (_, index) => {
					let [dx, dy] = around(index / 10 - 0.25, index % 2 === 0 ? size : size * 0.48);
					return [x + dx, y + dy] as const;
				});
				effect.draw(flat(points, y < -0.5 ? "Y" : "y"));
				if (y >= -0.5) effect.mark(ball(x - 0.3, y - 0.3, size * 0.32, size * 0.32, "w"));
			}
		}),
	};
}

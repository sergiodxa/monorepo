/**
 * Stones that burst out of a middle and fall around it, with their dust. One of the animations of the magic of
 * earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { EARTH, animate, around, puffs, ring, scatter } from "../effect";

/** Stones that burst out of a middle and fall around it, with their dust. */
export function stones(radius: number, count: number): Animation {
	let [width, height] = [Math.ceil(radius * 2.4 + 10), Math.ceil(radius * 1.9 + 20)];
	let anchor = [width / 2, height * 0.62] as const;
	return animate(
		{ frames: 8, rate: 12, loops: false, width, height, anchor },
		EARTH,
		(effect, frame) => {
			let share = frame / 7;
			let out = Math.min(1, share * 1.5);
			effect.mark(
				ring(radius * (0.4 + out * 0.6), 3, share > 0.6 ? "g" : "h", 0.55, share > 0.4 ? 11 : 0),
			);
			if (share < 0.85) {
				effect.mark(...puffs(9, radius * out * 0.6, radius * 0.17 * (1.2 - share), "hhg", share));
			}
			for (let stone = 0; stone < count; stone++) {
				if (share > 0.75 && stone % 2 === frame % 2) continue;
				let far = radius * (0.45 + scatter(stone, 1) * 0.5) * out;
				let [x, y] = around(stone / count + scatter(stone, 2) * 0.05, far, 0.55);
				let up = Math.sin(out * Math.PI) * radius * 0.35 * (0.6 + scatter(stone, 3));
				let size = 1.8 + scatter(stone, 4) * 2.4;
				effect.draw(ball(x, y - up, size, size * 0.85, "erR"));
			}
		},
	);
}

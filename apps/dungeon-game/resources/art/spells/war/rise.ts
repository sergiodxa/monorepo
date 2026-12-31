/**
 * Somebody with a standard who comes: a light from the floor, and a banner that opens in it. One of the
 * animations of the magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { WAR } from "./colors";
import { planted } from "./planted";

/** Somebody with a standard who comes: a light from the floor, and a banner that opens in it. */
export const rise: Animation = animate(
	{ width: 76, height: 86, anchor: [38, 70], frames: 9, rate: 12, loops: false },
	WAR,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		let wide = Math.min(1, share * 2.4);
		effect.mark(ball(0, 0, 23 * wide + 1, 10 * wide + 0.5, "d"));
		effect.mark(
			ring(25, 1.8, share > 0.75 ? "g" : "r", 0.45, 8, share * 0.3),
			ring(18, 1.2, share > 0.75 ? "G" : "y", 0.45, 8, -share * 0.3),
		);
		for (let index = 0; index < 8; index++) {
			let [x, y] = around(index / 8 + 0.06, 20, 0.45);
			let tall = open * (18 + scatter(index, 101) * 30);
			effect.mark(
				limb(
					[
						[x, y],
						[x, y - tall],
					],
					1.5 * open + 0.2,
					0.3,
					index % 2 === 0 ? "g" : "h",
				),
			);
		}
		if (share > 0.1 && share < 0.8) {
			let drop = (1 - Math.min(1, share * 1.8)) * 14;
			for (let part of planted(Math.sin(share * 9) * 3, drop)) effect.mark(...part);
		}
	},
);

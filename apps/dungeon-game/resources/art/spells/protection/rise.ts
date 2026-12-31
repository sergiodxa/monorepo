/**
 * Somebody of marble who comes: a block that rises from the floor, cracks and lets them out. One of the
 * animations of the magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, around, puffs, ring, scatter, splinter } from "../effect";

import { PROTECTION } from "./colors";

/** Somebody of marble who comes: a block that rises from the floor, cracks and lets them out. */
export const rise: Animation = animate(
	{ width: 76, height: 78, anchor: [38, 62], frames: 9, rate: 12, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(
			ball(0, 0, 23 * Math.min(1, share * 2.4) + 1, 10 * Math.min(1, share * 2.4) + 0.5, "d"),
		);
		effect.mark(ring(25, 1.8, share > 0.75 ? "G" : "y", 0.45, 8, share * 0.3));
		if (share < 0.7) {
			let tall = 38 * Math.min(1, 0.15 + share * 2);
			let wide = 11;
			effect.draw(
				flat(
					[
						[-wide, 1],
						[-wide, -tall],
						[2, -tall - 3],
						[2, 4],
					],
					"s",
				),
				flat(
					[
						[2, 4],
						[2, -tall - 3],
						[wide, -tall],
						[wide, 1],
					],
					"m",
				),
			);
			if (share > 0.35) {
				effect.mark(
					limb(
						[
							[-3, -tall - 1],
							[-5, -tall * 0.7],
							[0, -tall * 0.5],
							[-4, -tall * 0.2],
						],
						0.7,
						0.7,
						"M",
					),
					limb(
						[
							[0, -tall * 0.5],
							[6, -tall * 0.4],
							[9, -tall * 0.6],
						],
						0.6,
						0.6,
						"M",
					),
				);
			}
			effect.mark(...puffs(8, 14 + share * 8, 4 * (1 - share), "sm", share));
			return;
		}
		let out = (share - 0.6) / 0.4;
		for (let index = 0; index < 12; index++) {
			let [x, y] = around(index / 12 + 0.03, 10 + out * 20, 0.6);
			let high = 18 * scatter(index, 121) + 14 * Math.sin(out * Math.PI);
			effect.draw(
				...splinter([x, y - high], scatter(index, 122) + out, 4.6 * (1.3 - out), 2, "s", "m"),
			);
		}
	},
);

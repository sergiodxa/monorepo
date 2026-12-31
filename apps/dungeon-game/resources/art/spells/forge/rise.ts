/**
 * Plates that climb from a circle of embers to where a body would be. One of the animations of the magic of
 * the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { FORGE } from "./colors";
import { piece } from "./piece";

/** Plates that climb from a circle of embers to where a body would be. */
export const rise: Animation = animate(
	{ frames: 9, rate: 12, loops: false, width: 76, height: 72, anchor: [38, 54] },
	FORGE,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		effect.mark(ball(0, 0, 22 * Math.min(1, share * 2.4), 10 * Math.min(1, share * 2.4), "D"));
		effect.mark(
			ring(24, 1.8, share > 0.75 ? "g" : "r", 0.45, 6, share * 0.4),
			ring(17, 1.2, share > 0.75 ? "g" : "f", 0.45, 6, -share * 0.4),
		);
		for (let index = 0; index < 8; index++) {
			if (share > 0.8) break;
			let near = 1 - Math.min(1, share * 1.25);
			let [x, y] = around(index / 8 + share * 0.5, 6 + near * 24, 0.5);
			effect.draw(...piece([x, y - 6 - share * (6 + index * 3)], index, 0.9));
		}
		for (let index = 0; index < 9; index++) {
			let [x, y] = around(index / 9 + 0.05, 20, 0.45);
			effect.mark(
				ball(x, y - open * 26 * scatter(index, 81), 1.4 * open + 0.2, 1.8 * open + 0.2, "f"),
			);
		}
	},
);

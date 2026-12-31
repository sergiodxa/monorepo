/**
 * The strength a cry leaves on the character: short red strokes that climb around them. One of the animations
 * of the magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { limb } from "../../creatures/figure";
import { animate, around, scatter } from "../effect";

import { WAR } from "./colors";

/** The strength a cry leaves on the character: short red strokes that climb around them. */
export const roused = animate(
	{ width: 40, height: 48, anchor: [20, 38], frames: 8, rate: 12, loops: true },
	WAR,
	(effect, frame) => {
		for (let index = 0; index < 6; index++) {
			let climb = (frame / 8 + scatter(index, 93)) % 1;
			let [x, y] = around(index / 6 + 0.08, 11.5, 0.4);
			let top = y - 3 - climb * 20;
			let long = 5 * Math.sin(climb * Math.PI);
			if (long < 0.6) continue;
			let key = "yrrRR"[Math.floor(climb * 5)]!;
			effect.mark(
				limb(
					[
						[x, top],
						[x, top - long],
					],
					0.9,
					0.4,
					key,
				),
			);
		}
	},
);

/**
 * Embers that climb around whoever holds an enchanted weapon. One of the animations of the magic of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, around, scatter } from "../effect";

import { FORGE } from "./colors";
import { heatOf } from "./heat-of";

/** Embers that climb around whoever holds an enchanted weapon. */
export const embers = animate(
	{ width: 40, height: 48, anchor: [20, 38], frames: 8, rate: 10, loops: true },
	FORGE,
	(effect, frame) => {
		for (let index = 0; index < 7; index++) {
			let climb = (frame / 8 + scatter(index, 73)) % 1;
			let [x, y] = around(index / 7, 11, 0.4);
			let size = 1.2 * (1 - climb) + 0.3;
			let sway = Math.sin((climb + index) * 6) * 1.5;
			effect.mark(ball(x + sway, y - 4 - climb * 24, size, size, heatOf(climb)));
		}
	},
);

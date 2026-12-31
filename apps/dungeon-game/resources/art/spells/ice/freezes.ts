/**
 * Crystals come out of the floor in a circle and close on whoever rises between them. One of the animations of
 * the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ICE, animate, around, patch, scatter } from "../effect";

import { crystal } from "./crystal";
import { flake } from "./flake";

/** Crystals come out of the floor in a circle and close on whoever rises between them. */
export const freezes = animate(
	{ width: 68, height: 70, anchor: [34, 52], frames: 9, rate: 12, loops: false },
	ICE,
	(effect, frame) => {
		let share = frame / 8;
		let tall = Math.sin(Math.min(1, share * 1.1) * Math.PI);
		effect.mark(patch(6 + 10 * Math.min(1, share * 2.4), share > 0.8 ? "D" : "g", "h"));
		if (tall < 0.08) return;
		for (let index = 0; index < 8; index++) {
			let [x, y] = around(index / 8 + 0.06, 22, 0.5);
			effect.draw(...crystal([x, y], 3.2, (9 + scatter(index, 3) * 8) * tall, x * 0.16));
		}
		effect.draw(...crystal([0, 3], 7, 36 * tall, 0));
		for (let index = 0; index < 6; index++)
			effect.mark(...flake([scatter(index, 21) * 50 - 25, -scatter(index, 22) * 40 * share], 1.6));
	},
);

/**
 * The pool a cyclops climbs out of, which boils around whoever rises from it. One of the animations of the
 * magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { WATER, animate, around, ring, scatter } from "../effect";

import { spray } from "./spray";

/** The pool a cyclops climbs out of, which boils around whoever rises from it. */
export const surfaces = animate(
	{ width: 84, height: 72, anchor: [42, 50], frames: 9, rate: 12, loops: false },
	WATER,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.1) * Math.PI);
		effect.mark(
			ball(
				0,
				0,
				14 + 20 * Math.min(1, share * 2),
				7 + 11 * Math.min(1, share * 2),
				share > 0.8 ? "D" : "d",
			),
			ring(16 + share * 20, 2, share > 0.6 ? "g" : "h", 0.5),
		);
		for (let index = 0; index < 11; index++) {
			let [x, y] = around(index / 11, 25, 0.5);
			let tall = open * (5 + scatter(index, 100) * 9);
			if (tall > 1.5)
				effect.draw(
					limb(
						[
							[x, y],
							[x * 1.12, y - tall],
						],
						3,
						1.4,
						"ijJ",
					),
					ball(x * 1.12, y - tall, 2.2, 1.8, "wi"),
				);
		}
		effect.draw(...spray(12, 34, 22, share, 101));
	},
);

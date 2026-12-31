/**
 * A jet that flies to the right, by its middle: a rounded head of foam, its body, and the drops it sheds. One
 * of the animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { ball, flat, limb } from "../../creatures/figure";
import { WATER, animate } from "../effect";

import { DEEP } from "./deep";

/** A jet that flies to the right, by its middle: a rounded head of foam, its body, and the drops it sheds. */
export const flight = animate(
	{ width: 40, height: 16, anchor: [26, 8], frames: 4, rate: 16, loops: true },
	WATER,
	(effect, frame) => {
		let wave = (x: number): number => Math.sin(x * 0.45 + (frame * Math.PI) / 2) * 1.1;
		let body = [-20, -15, -10, -5, 0, 5].map((x): Point => [x, wave(x) * (x < 0 ? 1 : 0.4)]);
		effect.mark(limb(body, 1, 5, "g"));
		effect.draw(limb(body, 0.8, 3.9, DEEP), ball(6, 0, 5, 4.3, DEEP));
		effect.mark(
			limb(
				body.slice(1).map(([x, y]): Point => [x, y - 1.3]),
				0.3,
				0.9,
				"i",
			),
			ball(7.6, -1.6, 2, 1.3, "w"),
			flat(
				[
					[10, -3],
					[12, 0],
					[10, 3],
					[11, 0],
				],
				"w",
			),
		);
		for (let index = 0; index < 3; index++) {
			let back = ((frame + index * 1.4) % 4) * 3;
			effect.draw(ball(-6 - back - index * 2, (index - 1) * 4.6, 1.3, 1.1, "ij"));
		}
	},
);

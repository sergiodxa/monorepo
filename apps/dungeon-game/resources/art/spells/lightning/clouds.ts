/**
 * Dark clouds that drift under the ceiling, and light up from inside once in a while. One of the animations of
 * the magic of lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball, limb } from "../../creatures/figure";
import { LIGHTNING, animate, jagged, scatter } from "../effect";

/** Dark clouds that drift under the ceiling, and light up from inside once in a while. */
export const clouds = animate(
	{ width: 132, height: 44, anchor: [66, 22], frames: 6, rate: 5, loops: true },
	LIGHTNING,
	(effect, frame) => {
		let isLit = frame === 4;
		let drift = [0, 1, 2, 2, 1, 0][frame]!;
		let puffs = Array.from({ length: 19 }, (_, index) => {
			let isFront = index >= 9;
			let x = isFront ? -50 + (index - 9) * 11.2 : -42 + index * 10.6;
			let size = (isFront ? 8 : 10) * (0.8 + scatter(index, 31) * 0.4);
			return {
				x: x + (isFront ? drift : -drift),
				y: (isFront ? 5 : -4) + Math.abs(x) * 0.06,
				size,
			};
		});
		/** The same clouds again, higher and smaller, are where the light touches them. */
		let layer = (up: number, less: number, key: string): Shape[] =>
			puffs.map(({ size, x, y }) => ball(x, y - up, (size - less) * 1.3, size - less, key));
		effect.draw(
			...layer(0, 0, isLit ? "V" : "K"),
			...layer(2.6, 1.6, isLit ? "v" : "C"),
			...layer(6, 4.4, isLit ? "w" : "c"),
		);
		if (isLit)
			effect.draw(
				limb(jagged([-26, 6], [-20, 20], 3, 3, 4), 0.9, 0.5, "y"),
				limb(jagged([22, 7], [30, 19], 3, 3, 6), 0.9, 0.5, "y"),
			);
	},
);

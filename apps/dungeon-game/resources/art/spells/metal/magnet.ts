/**
 * The magnet itself, which hangs over the middle with its poles down and shakes with what it draws. One of the
 * animations of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { ball, curve, flat, limb } from "../../creatures/figure";
import { animate, ring, scatter } from "../effect";

import { METAL } from "./colors";

/** The magnet itself, which hangs over the middle with its poles down and shakes with what it draws. */
export const magnet = animate(
	{ width: 34, height: 40, anchor: [17, 34], frames: 4, rate: 14, loops: true },
	METAL,
	(effect, frame) => {
		let lean = [0, 0.7, 0, -0.7][frame]!;
		let y = -21 + (frame % 2);
		let half = (side: number): Point[] =>
			curve([
				[lean, y - 8],
				[side * 8 + lean, y - 4],
				[side * 9 + lean, y + 4],
				[side * 9, y + 6],
			]);
		effect.draw(limb(half(-1), 3.6, 3.6, "rrR"), limb(half(1), 3.6, 3.6, "rRR"));
		for (let side of [-1, 1]) {
			effect.draw(
				flat(
					[
						[side * 9 - 3.8, y + 6],
						[side * 9 + 3.8, y + 6],
						[side * 9 + 3.8, y + 12],
						[side * 9 - 3.8, y + 12],
					],
					"s",
				),
			);
			effect.mark(
				flat(
					[
						[side * 9 + 1, y + 6],
						[side * 9 + 3.6, y + 6],
						[side * 9 + 3.6, y + 11.6],
						[side * 9 + 1, y + 11.6],
					],
					"m",
				),
			);
			effect.mark(ring(0, 0, "w"));
		}
		effect.mark(
			limb(
				curve([
					[lean - 1, y - 9.4],
					[lean - 7, y - 6.5],
					[lean - 9.6, y],
				]),
				0.9,
				0.5,
				"w",
			),
		);
		for (let index = 0; index < 3; index++) {
			let up = (index / 3 + frame / 4) % 1;
			let side = index % 2 === 0 ? -1 : 1;
			effect.mark(
				ball(side * (3 + scatter(index, 45) * 5), y + 28 - up * 14, 1 - up * 0.4, 1, "h"),
			);
		}
	},
);

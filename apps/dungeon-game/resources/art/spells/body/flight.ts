/**
 * The fist that leaves the hand and crosses the room to the right. One of the animations of the magic of the
 * body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, limb } from "../../creatures/figure";
import { animate, scatter } from "../effect";

import { BODY } from "./colors";

/** A closed hand that goes to the right, as large as it is asked for. */
function fist(size: number): Shape[] {
	let finger = (row: number): Shape =>
		limb(
			[
				[0.6 * size, row * 2.3 * size],
				[4.2 * size, row * 2.3 * size],
			],
			1.5 * size,
			1.6 * size,
			"wsS",
		);
	return [
		limb(
			[
				[-9 * size, 0],
				[-5 * size, 0],
			],
			3 * size,
			3.4 * size,
			"bB",
		),
		ball(-1.4 * size, 0, 4.8 * size, 5 * size, "sS"),
		finger(1.6),
		finger(0.55),
		finger(-0.55),
		finger(-1.6),
	];
}

/** The lines between the fingers, the thumb over them and the turns of the linen. */
function creases(size: number): Shape[] {
	let line = (from: Point, to: Point, key: string, width = 0.35): Shape =>
		limb(
			[
				[from[0] * size, from[1] * size],
				[to[0] * size, to[1] * size],
			],
			width * size,
			width * size,
			key,
		);
	return [
		...[-2.5, 0, 2.5].map((y) => line([1.6, y], [5.4, y], "R")),
		line([-3, 3.6], [2.4, 1], "o", 1.5),
		line([-3, 3.4], [2.2, 0.9], "s", 1),
		line([-7.6, -2.8], [-6.4, 2.8], "B"),
		line([-5.4, -3], [-4.2, 3], "B"),
	];
}

/** The fist that leaves the hand and crosses the room to the right. */
export const flight = animate(
	{ width: 44, height: 24, anchor: [32, 12], frames: 4, rate: 16, loops: true },
	BODY,
	(effect, frame) => {
		for (let index = 0; index < 5; index++) {
			let y = (index - 2) * 2.6;
			let long = 10 + scatter(index, frame + 11) * 12;
			effect.mark(
				limb(
					[
						[-5, y],
						[-8 - long, y * 0.7],
					],
					1.7,
					0.3,
					index % 2 === 0 ? "g" : "h",
				),
			);
		}
		effect.mark(ball(1, 0, 9.4, 8.2 + (frame % 2) * 0.8, "D"));
		effect.draw(...fist(1)).mark(...creases(1));
	},
);

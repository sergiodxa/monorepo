/**
 * The face of Medusa over the way she looks, whose eyes open and light up what is ahead. One of the animations
 * of the magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, curve, flat, limb } from "../../creatures/figure";
import { animate, around, rays, ring } from "../effect";

import { PROTECTION } from "./colors";
import { sparks } from "./sparks";

/** A snake of the hair of Medusa: how it leaves her head, and the head it ends in. */
function snake(turn: number, sway: number, size: number): { body: Shape[]; marks: Shape[] } {
	let from = around(turn, 9 * size);
	let across: Point = [-Math.sin(turn * Math.PI * 2), Math.cos(turn * Math.PI * 2)];
	let bend = (far: number, side: number): Point => {
		let [x, y] = around(turn, far * size);
		return [x + across[0] * side * size, y + across[1] * side * size];
	};
	let tip = bend(22, sway * 2.4);
	return {
		body: [
			limb(
				curve([from, bend(14, -sway * 3), bend(18, sway * 3), tip]),
				2.1 * size,
				1.4 * size,
				"vV",
			),
			ball(tip[0], tip[1], 2.4 * size, 2 * size, "vV"),
		],
		marks: [ball(tip[0], tip[1] - 0.4, 0.6 * size, 0.6 * size, "K")],
	};
}

/** The face of Medusa over the way she looks, whose eyes open and light up what is ahead. */
export const face = animate(
	{ width: 72, height: 68, anchor: [36, 36], frames: 10, rate: 13, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 10;
		if (share > 0.85) {
			effect.mark(...sparks(12, 26, share, 115), ring(24, 1, "e"));
			return;
		}
		let size = 0.7 + Math.min(1, share * 2.4) * 0.5;
		let isOpen = share > 0.25;
		if (isOpen) effect.mark(...rays(10, 14, 33, 2.4, "e", share * 0.2), ball(0, 0, 27, 26, "E"));
		for (let index = 0; index < 9; index++) {
			let turn = 0.5 + ((index + 0.5) / 9) * 0.5 + (index - 4) * 0.02;
			let hair = snake(turn, Math.sin(share * 14 + index * 1.7), size);
			effect.draw(...hair.body);
			effect.mark(...hair.marks);
		}
		effect.draw(
			ball(0, 1 * size, 9.6 * size, 11 * size, "smM"),
			flat(
				[
					[-6 * size, 7 * size],
					[6 * size, 7 * size],
					[0, 14.5 * size],
				],
				"m",
			),
		);
		for (let side of [-1, 1]) {
			let at: Point = [side * 4.2 * size, 0];
			effect.mark(
				limb(
					[
						[side * 1.6 * size, -2.4 * size],
						[side * 7.4 * size, -5 * size],
					],
					1 * size,
					0.6 * size,
					"V",
				),
			);
			if (!isOpen) {
				effect.mark(
					limb(
						[
							[at[0] - 2.4, 0],
							[at[0] + 2.4, 0],
						],
						0.7,
						0.7,
						"K",
					),
				);
				continue;
			}
			effect.mark(
				ball(...at, 3.2 * size, 2.5 * size, "v"),
				ball(...at, 1.7 * size, 1.7 * size, "w"),
			);
			effect.mark(ball(...at, 0.7 * size, 1.8 * size, "K"));
		}
		effect.mark(
			limb(
				[
					[0, 1.6 * size],
					[-0.6 * size, 4.6 * size],
				],
				0.6 * size,
				0.6 * size,
				"M",
			),
			ball(0, 8.4 * size, 3.4 * size, 1.6 * size, "K"),
			limb(
				[
					[-2.4 * size, 7.5 * size],
					[2.4 * size, 7.5 * size],
				],
				0.6 * size,
				0.6 * size,
				"w",
			),
		);
	},
);

/**
 * The rock on its way down, by the middle of the rock, with its fire above it. One of the animations of the
 * magic of fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, curve, limb } from "../../creatures/figure";
import { FIRE, animate } from "../effect";

/** The rock on its way down, by the middle of the rock, with its fire above it. */
export const rock = animate(
	{ width: 40, height: 66, anchor: [18, 50], frames: 4, rate: 14, loops: true },
	FIRE,
	(effect, frame) => {
		let wave = [0, 2, 0, -2][frame]!;
		let tail = (reach: number, size: number, key: string): Shape =>
			limb(
				curve([
					[0, 0],
					[4 + wave * 0.3, -reach * 0.45],
					[9 + wave, -reach],
				]),
				size,
				0.5,
				key,
			);
		effect.draw(
			tail(44, 13, "R"),
			limb(
				[
					[-9, -2],
					[-7 - wave * 0.5, -22],
				],
				4,
				0.4,
				"R",
			),
			limb(
				[
					[10, -3],
					[17 + wave * 0.5, -24],
				],
				4,
				0.4,
				"R",
			),
		);
		effect.mark(tail(36, 11.4, "r"), tail(26, 9.6, "f"), tail(17, 7, "w"));
		effect.draw(
			ball(0, 2, 10, 9.6, "kkK"),
			ball(-5, -3, 4.6, 4, "kK"),
			ball(6, -1, 4.4, 4.6, "kK"),
		);
		let cracks: Point[][] = [
			[
				[-7, 1],
				[-2, 4],
				[-3, 9],
			],
			[
				[-2, 4],
				[4, 2],
				[8, 5],
			],
			[
				[2, -6],
				[4, 2],
			],
		];
		effect.mark(
			...cracks.map((joints) => limb(joints, 0.9, 0.6, "r")),
			ball(-2, 4, 1.4, 1.4, "f"),
			ball(4, 2, 1.2, 1.2, "f"),
		);
	},
);

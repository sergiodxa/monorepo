/**
 * A ball of fire that flies to the right, by the middle of the ball. One of the animations of the magic of
 * fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball, curve, limb } from "../../creatures/figure";
import { FIRE, animate } from "../effect";

/** A ball of fire that flies to the right, by the middle of the ball. */
export const flight = animate(
	{ width: 30, height: 18, anchor: [21, 9], frames: 4, rate: 14, loops: true },
	FIRE,
	(effect, frame) => {
		let wave = [0, 1.6, 0, -1.6][frame]!;
		let tail = (reach: number, size: number, key: string): Shape =>
			limb(
				curve([
					[0, 0],
					[-6, wave * 0.4],
					[-reach, wave],
				]),
				size,
				0.4,
				key,
			);
		effect.draw(
			tail(18, 6.2, "R"),
			limb(
				[
					[-3, -3],
					[-12, -5.5 - wave * 0.4],
				],
				2.4,
				0.3,
				"R",
			),
			limb(
				[
					[-3, 3],
					[-13, 5.2 - wave * 0.4],
				],
				2.4,
				0.3,
				"R",
			),
		);
		effect.mark(tail(14, 5.2, "r"), tail(9, 4.2, "f"), ball(0.6, -0.4, 3, 2.8, "w"));
		effect.mark(
			ball(-16, -4 - wave * 0.6, 0.7, 0.7, "f"),
			ball(-19, 3 + wave * 0.5, 0.6, 0.6, "r"),
		);
	},
);

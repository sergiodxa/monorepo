/**
 * A dart that flies to the right, by its middle, with drops of its venom behind it. One of the animations of
 * the magic of darkness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, curve, flat, limb } from "../../creatures/figure";
import { DARKNESS, animate } from "../effect";

/** A dart that flies to the right, by its middle, with drops of its venom behind it. */
export const flight = animate(
	{ width: 34, height: 14, anchor: [21, 7], frames: 4, rate: 14, loops: true },
	DARKNESS,
	(effect, frame) => {
		let wave = [0, 1.2, 0, -1.2][frame]!;
		effect.mark(
			limb(
				curve([
					[-4, 0],
					[-11, wave],
					[-19, -wave],
				]),
				1.8,
				0.3,
				"g",
			),
		);
		effect.draw(
			flat(
				[
					[-7, 0],
					[-10, -4],
					[-15, -4.6],
					[-12, 0],
					[-15, 4.6],
					[-10, 4],
				],
				"P",
			),
			limb(
				[
					[-12, 0],
					[4, 0],
				],
				1.1,
				1.1,
				"V",
			),
			flat(
				[
					[12, 0],
					[2, -3.6],
					[4, 0],
					[2, 3.6],
				],
				"n",
			),
		);
		effect.mark(
			limb(
				[
					[-11, -0.5],
					[3, -0.5],
				],
				0.5,
				0.5,
				"p",
			),
			flat(
				[
					[12, 0],
					[2, 3.6],
					[4, 0],
				],
				"N",
			),
		);
		effect.mark(
			ball(6, -0.4, 1.1, 0.6, "w"),
			ball(-13 - frame, wave + 2, 1, 1, "n"),
			ball(-18 + frame, -wave - 1.6, 0.7, 0.7, "N"),
		);
	},
);

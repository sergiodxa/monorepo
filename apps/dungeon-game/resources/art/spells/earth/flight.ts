/**
 * A stone that tumbles to the right, by its middle, with the dust it leaves. One of the animations of the
 * magic of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { EARTH, animate, around } from "../effect";

import { stone } from "./stone";

/** A stone that tumbles to the right, by its middle, with the dust it leaves. */
export const flight = animate(
	{ width: 34, height: 22, anchor: [22, 11], frames: 4, rate: 11, loops: true },
	EARTH,
	(effect, frame) => {
		let turn = frame / 28;
		effect.mark(
			ball(-10 - frame, -2, 3 - frame * 0.4, 2.4, "g"),
			ball(-15 + frame, 3, 2, 1.7, "g"),
			ball(-18 + frame * 0.5, -3, 1.2, 1, "h"),
		);
		effect.draw(...stone([0, 0], 8.4, turn));
		let [x, y] = around(turn * 7, 3);
		effect.mark(
			limb(
				[
					[x - 1, y - 2],
					[x + 1, y],
					[x, y + 3],
				],
				0.6,
				0.4,
				"K",
			),
			ball(-3, -4.4, 1.6, 0.8, "w"),
		);
	},
);

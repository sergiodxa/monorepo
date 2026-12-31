/**
 * A nail that flies to the right, with the air it cuts behind it. One of the animations of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { flat, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { METAL } from "./colors";

/** A nail that flies to the right, with the air it cuts behind it. */
export const nail = animate(
	{ width: 38, height: 14, anchor: [28, 7], frames: 4, rate: 20, loops: true },
	METAL,
	(effect, frame) => {
		let shake = frame % 2 === 0 ? 1 : -1;
		effect.mark(
			limb(
				[
					[-13, 0],
					[-26, 0],
				],
				1.6,
				0.3,
				"g",
			),
			limb(
				[
					[-13, shake * 3],
					[-20 - frame, shake * 3],
				],
				0.7,
				0.3,
				"h",
			),
			limb(
				[
					[-12, -shake * 3.4],
					[-17, -shake * 3.4],
				],
				0.6,
				0.3,
				"g",
			),
		);
		effect.draw(
			flat(
				[
					[-8, -2],
					[5, -1.6],
					[10, 0],
					[5, 1.6],
					[-8, 2],
				],
				"m",
			),
			flat(
				[
					[-8, -2],
					[5, -1.6],
					[10, 0],
					[-8, -0.3],
				],
				"s",
			),
			flat(
				[
					[-10.5, -4],
					[-8, -4],
					[-8, 4],
					[-10.5, 4],
				],
				"M",
			),
			flat(
				[
					[-10.5, -4],
					[-8, -4],
					[-8, -1],
					[-10.5, -1],
				],
				"s",
			),
		);
	},
);

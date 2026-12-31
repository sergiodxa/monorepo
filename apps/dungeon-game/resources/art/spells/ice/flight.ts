/**
 * A splinter that flies to the right, by its middle. One of the animations of the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { flat, limb } from "../../creatures/figure";
import { ICE, animate } from "../effect";

import { flake } from "./flake";

/** A splinter that flies to the right, by its middle. */
export const flight = animate(
	{ width: 32, height: 14, anchor: [18, 7], frames: 3, rate: 14, loops: true },
	ICE,
	(effect, frame) => {
		effect.mark(
			limb(
				[
					[-6, 0],
					[-16 + frame, 0],
				],
				1,
				0.4,
				"g",
			),
			limb(
				[
					[-4, -3],
					[-12 - frame, -3],
				],
				0.5,
				0.3,
				"h",
			),
			limb(
				[
					[-4, 3],
					[-14 + frame * 2, 3],
				],
				0.5,
				0.3,
				"h",
			),
		);
		effect.draw(
			flat(
				[
					[12, 0],
					[3, -4.4],
					[-7, -2],
					[-10, 0],
				],
				"i",
			),
			flat(
				[
					[12, 0],
					[3, 4.4],
					[-7, 2],
					[-10, 0],
				],
				"J",
			),
			flat(
				[
					[12, 0],
					[3, 1.4],
					[-10, 0],
					[3, -1.6],
				],
				"j",
			),
		);
		effect.mark(
			limb(
				[
					[-2, -1.8],
					[4, -2.6],
				],
				0.6,
				0.6,
				"w",
			),
			...flake([-11 - frame * 1.5, frame % 2 === 0 ? -4 : 4], 1),
		);
		if (frame === 1) effect.mark(...flake([4, -3], 2));
	},
);

/**
 * A blade that flies to the right, bent like a new moon, with the air it opens behind it. One of the
 * animations of the magic of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { curve, flat, limb } from "../../creatures/figure";
import { WIND, animate } from "../effect";

/** A blade that flies to the right, bent like a new moon, with the air it opens behind it. */
export const flight = animate(
	{ width: 34, height: 28, anchor: [22, 14], frames: 4, rate: 16, loops: true },
	WIND,
	(effect, frame) => {
		let wave = [0, 1, 0, -1][frame]!;
		effect.mark(
			limb(
				curve([
					[-1, -8],
					[-9, -7 + wave],
					[-19, -5 - wave],
				]),
				1,
				0.3,
				"h",
			),
			limb(
				curve([
					[-1, 8],
					[-9, 7 - wave],
					[-19, 5 + wave],
				]),
				1,
				0.3,
				"h",
			),
			limb(
				[
					[0, wave],
					[-15 - (frame % 2) * 3, wave * 0.5],
				],
				1.3,
				0.3,
				"g",
			),
		);
		/** A moon as thick as asked, by the point its two horns reach. */
		let moon = (front: number, back: number, tall: number, key: string): Shape =>
			flat(
				[
					...curve([
						[-5, -tall],
						[front * 0.75, -tall * 0.55],
						[front, 0],
						[front * 0.75, tall * 0.55],
						[-5, tall],
					]),
					...curve([
						[-5, tall],
						[back, tall * 0.45],
						[back + 1.2, 0],
						[back, -tall * 0.45],
						[-5, -tall],
					]),
				],
				key,
			);
		effect.draw(moon(9, 0, 12, "j"));
		effect.mark(moon(8.4, 2.4, 10.4, "i"), moon(8.2, 5, 8.4, "w"));
	},
);

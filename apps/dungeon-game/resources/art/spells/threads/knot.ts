/**
 * The knot over a foe that is tied: two loops of gold and the ends that wave under it. One of the animations
 * of the magic of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, curve, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { THREAD } from "./colors";

/** The knot over a foe that is tied: two loops of gold and the ends that wave under it. */
export const knot: Animation = animate(
	{ width: 18, height: 16, anchor: [9, 9], frames: 4, rate: 6, loops: true },
	THREAD,
	(effect, frame) => {
		let sway = [0, 0.8, 0, -0.8][frame]!;
		for (let side of [-1, 1]) {
			effect.draw(
				limb(
					[
						[0, 0],
						[side * 2.4 + sway, 4.4],
					],
					0.9,
					0.6,
					"Y",
				),
				limb(
					curve([
						[0, 0],
						[side * 4.6, -3.6],
						[side * 5.8, 0],
						[0, 0.4],
					]),
					0.9,
					0.9,
					"y",
				),
			);
		}
		effect.draw(ball(0, 0, 1.5, 1.5, "wy"));
	},
);

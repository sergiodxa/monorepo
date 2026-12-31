/**
 * What hangs over whoever is afraid: a small pale face with its mouth open, that shakes, and its sweat. One of
 * the animations of the magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { WAR } from "./colors";

/** What hangs over whoever is afraid: a small pale face with its mouth open, that shakes, and its sweat. */
export const fright = animate(
	{ width: 26, height: 22, anchor: [13, 17], frames: 4, rate: 11, loops: true },
	WAR,
	(effect, frame) => {
		let x = [-0.75, 0.25, 0.75, -0.25][frame]!;
		effect.draw(ball(x, -7, 5.2, 5, "ssm"), ball(x, -3.6, 3.4, 2.8, "sm"));
		effect.mark(
			ball(x - 2.1, -7.6, 1.2, 1.6, "K"),
			ball(x + 2.1, -7.6, 1.2, 1.6, "K"),
			ball(x, -3.4, 1.3, 1.7, "K"),
		);
		let fallen = (frame / 4) * 3;
		for (let side of [-1, 1]) {
			effect.mark(
				limb(
					[
						[side * 8, -11 + fallen],
						[side * 9, -8.6 + fallen],
					],
					0.8,
					1.1,
					"h",
				),
			);
		}
	},
);

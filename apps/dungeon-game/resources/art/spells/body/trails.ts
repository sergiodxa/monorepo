/**
 * The trails that whirl around whoever is in a frenzy. One of the animations of the magic of the body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { ball, limb } from "../../creatures/figure";
import { animate, around, scatter } from "../effect";

import { BODY } from "./colors";

/** The trails that whirl around whoever is in a frenzy. */
export const trails = animate(
	{ width: 48, height: 48, anchor: [24, 36], frames: 8, rate: 18, loops: true },
	BODY,
	(effect, frame) => {
		for (let index = 0; index < 3; index++) {
			let turn = frame / 8 + index / 3;
			let high = -4 - index * 7;
			let joints = Array.from({ length: 6 }, (_, step): Point => {
				let [x, y] = around(turn - step * 0.045, 14 - index, 0.36);
				return [x, y + high];
			});
			effect.mark(limb(joints, 1.5, 0.2, "r"), limb(joints.slice(0, 3), 0.7, 0.2, "y"));
		}
		for (let index = 0; index < 5; index++) {
			let climb = (frame / 8 + scatter(index, 17)) % 1;
			let [x] = around(index / 5 + 0.1, 10);
			effect.mark(ball(x, -2 - climb * 26, 0.8, 2 * (1 - climb) + 0.4, "h"));
		}
	},
);

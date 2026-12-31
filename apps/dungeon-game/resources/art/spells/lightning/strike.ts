/**
 * A bolt from the clouds to the floor, by the place it lands on. One of the animations of the magic of
 * lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { LIGHTNING, animate, jagged, rays } from "../effect";

import { drawBolt } from "./draw-bolt";

/** A bolt from the clouds to the floor, by the place it lands on. */
export const strike = animate(
	{ width: 40, height: 132, anchor: [20, 122], frames: 4, rate: 20, loops: false },
	LIGHTNING,
	(effect, frame) => {
		let joints = jagged([4, -120], [0, 0], 9, 7, 40 + frame);
		if (frame === 3) {
			effect.mark(limb(joints, 0.6, 0.5, "v"));
			return;
		}
		let fork = joints[4]!;
		effect.draw(
			limb(
				jagged(fork, [fork[0] + (frame % 2 === 0 ? 11 : -11), fork[1] + 26], 3, 3, frame),
				1.2,
				0.5,
				"v",
			),
		);
		drawBolt(effect, joints, frame === 0 ? 1.1 : 1.6);
		effect.draw(...rays(7, 0, 12, 1.8, "y", 0.25), ball(0, 0, 5.6, 3.6, "y"));
		effect.mark(ball(0, 0, 4, 2.4, "w"));
	},
);

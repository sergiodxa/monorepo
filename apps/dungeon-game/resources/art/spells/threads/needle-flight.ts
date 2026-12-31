/**
 * The needle on its way to the right, with its thread behind. One of the animations of the magic of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, curve, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { THREAD } from "./colors";

/** The needle on its way to the right, with its thread behind. */
export const needleFlight: Animation = animate(
	{ width: 42, height: 14, anchor: [32, 7], frames: 4, rate: 14, loops: true },
	THREAD,
	(effect, frame) => {
		let wave = (x: number): Point => [x, Math.sin(x * 0.42 + (frame / 4) * Math.PI * 2) * 2];
		let tail = [-30, -26, -22, -18, -14, -10].map((x): Point => wave(x));
		effect.mark(limb(curve([...tail, [-6, 0]]), 0.4, 1.7, "g"));
		effect.mark(limb(curve([...tail, [-6, 0]]), 0.35, 0.6, "w"));
		effect.draw(
			limb(
				[
					[-6, 0],
					[2, 0],
					[8, 0],
				],
				1.9,
				0.5,
				"yY",
			),
		);
		effect.mark(
			ball(-4.6, 0, 1.1, 0.5, "o"),
			limb(
				[
					[-1, -0.6],
					[6, -0.1],
				],
				0.35,
				0.3,
				"w",
			),
		);
	},
);

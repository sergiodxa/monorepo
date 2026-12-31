/**
 * The silk around a foe that cannot move: bands across it, and the ends that hold it to the floor. One of the
 * animations of the magic of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, curve, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { THREAD } from "./colors";

/** The silk around a foe that cannot move: bands across it, and the ends that hold it to the floor. */
export const cocoon: Animation = animate(
	{ width: 40, height: 40, anchor: [20, 32], frames: 4, rate: 8, loops: true },
	THREAD,
	(effect, frame) => {
		let tight = [0, 0.6, 0, -0.6][frame]!;
		for (let side of [-1, 1]) {
			for (let foot of [8, 14]) {
				let end: Point = [side * foot, 3 - (foot - 8) * 0.5];
				effect.mark(limb([[side * 5, -9 - foot * 0.4], end], 0.9, 0.9, "d"));
				effect.mark(limb([[side * 5, -9 - foot * 0.4], end], 0.5, 0.5, "i"));
				effect.draw(ball(end[0], end[1], 1.1, 1.1, "yY"));
			}
		}
		for (let band = 0; band < 4; band++) {
			let y = -2 - band * 5;
			let half = 7.6 + Math.sin((band / 3) * Math.PI) * 2 + (band % 2 === 0 ? tight : -tight);
			let lean = band % 2 === 0 ? 2 : -2;
			effect.draw(
				limb(
					curve([
						[-half, y - lean * 0.6],
						[0, y + 1.8],
						[half, y + lean * 0.6],
					]),
					1.1,
					1.1,
					band % 2 === 0 ? "wib" : "ib",
				),
			);
		}
	},
);

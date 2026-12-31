/**
 * The ring a hoof opens on the floor. One of the animations of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, around, ring } from "../effect";

import { SOUND } from "./colors";
import { sparkle } from "./sparkle";

/** The ring a hoof opens on the floor. */
export const hoof = animate(
	{ width: 64, height: 64, anchor: [32, 32], frames: 6, rate: 16, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 5;
		let far = 8 + share * 20;
		effect.mark(
			ring(far, 2.6 - share * 1.6, share > 0.7 ? "g" : "t"),
			ring(far * 0.6, 1.6 - share, share > 0.6 ? "G" : "h"),
		);
		for (let index = 0; index < 5; index++) {
			let [x, y] = around(index / 5 + 0.05, far);
			effect.mark(sparkle([x, y], 2.6 * (1.2 - share), index % 2 === 0 ? "w" : "y"));
		}
	},
);

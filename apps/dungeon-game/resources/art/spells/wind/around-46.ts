/**
 * The hurricane: walls of wind around a calm middle, where whoever cast it can be seen. One of the animations
 * of the magic of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WIND, animate, ring } from "../effect";

import { carried } from "./carried";
import { swirl } from "./swirl";

/** The hurricane: walls of wind around a calm middle, where whoever cast it can be seen. */
export const around46 = animate(
	{ width: 104, height: 104, anchor: [52, 52], frames: 6, rate: 16, loops: true },
	WIND,
	(effect, frame) => {
		let spin = frame / 6;
		effect.mark(ring(46, 17, "D"));
		effect.mark(swirl(46, { arms: 4, from: 0.56, spin, twist: 1.1 }));
		effect.mark(ring(46, 1.2, "h", 1, 8, spin / 8), ring(30, 0.8, "g", 1, 4, spin / 4));
		effect.mark(...carried(46, 22, spin, 0.68));
	},
);

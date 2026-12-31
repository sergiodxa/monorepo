/**
 * One on fire, from its middle outward. One of the effects of the Loom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

import { SILKEN } from "./colors";
import { ringOf } from "./ring-of";
import { SPOKES } from "./spokes";
import { threadEnd } from "./thread-end";
import { WEB } from "./web-parts";

/** One on fire, from its middle outward. */
export const webLit = animate(
	{ ...WEB, frames: 6, rate: 14, loops: false },
	SILKEN,
	(effect, frame) => {
		let burnt = (frame + 1) / 6;
		for (let index = 0; index < SPOKES; index++) {
			effect.mark(limb([threadEnd(index, burnt), threadEnd(index, 1)], 0.6, 0.6, "b"));
			let [x, y] = threadEnd(index, burnt);
			let tall = 3 + scatter(index, frame) * 3;
			effect.mark(
				ball(x, y - tall * 0.4, 2.6, tall, "h"),
				ball(x, y - tall * 0.2, 1.8, tall * 0.7, "g"),
			);
			effect.mark(ball(x, y, 1, tall * 0.4, "f"));
		}
		for (let share of [0.58, 0.86])
			if (share > burnt)
				for (let index = 0; index < SPOKES; index++)
					effect.mark(limb(ringOf(index, share), 0.6, 0.6, "g"));
	},
);

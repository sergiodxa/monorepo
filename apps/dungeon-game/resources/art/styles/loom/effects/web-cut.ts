/**
 * What is left of one until the next trip: the ends of its threads. One of the effects of the Loom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

import { SILKEN } from "./colors";
import { SPOKES } from "./spokes";
import { threadEnd } from "./thread-end";
import { WEB } from "./web-parts";

/** What is left of one until the next trip: the ends of its threads. */
export const webCut = animate({ ...WEB, frames: 1, rate: 1, loops: true }, SILKEN, (effect) => {
	for (let index = 0; index < SPOKES; index++) {
		let share = 0.62 + scatter(index, 5) * 0.2;
		let [x, y] = threadEnd(index, share);
		effect.mark(
			limb([[x + 1.4 - (index % 3), y + 1.6], [x, y], threadEnd(index, 1)], 0.6, 0.6, "c"),
			ball(...threadEnd(index, 1), 1, 1, "b"),
		);
	}
});

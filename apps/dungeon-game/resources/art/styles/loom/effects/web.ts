/**
 * One that waits, with a light that runs along its threads. One of the effects of the Loom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { SILKEN } from "./colors";
import { ringOf } from "./ring-of";
import { SPOKES } from "./spokes";
import { threadEnd } from "./thread-end";
import { WEB } from "./web-parts";

/** One that waits, with a light that runs along its threads. */
export const web = animate({ ...WEB, frames: 8, rate: 3, loops: true }, SILKEN, (effect, frame) => {
	effect.mark(ball(0, 0, 18, 18, "s"));
	for (let share of [0.3, 0.58, 0.86])
		for (let index = 0; index < SPOKES; index++)
			effect.mark(limb(ringOf(index, share), 0.6, 0.6, index === frame ? "a" : "b"));
	for (let index = 0; index < SPOKES; index++)
		effect.mark(
			limb([[0, 0], threadEnd(index, 1)], 0.6, 0.6, index === frame ? "a" : "c"),
			ball(...threadEnd(index, 1), 1, 1, "a"),
		);
});

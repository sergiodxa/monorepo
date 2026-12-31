/**
 * The pool it leaves, with a shine that moves over it. One of the effects of the monsters of the swamp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate, patch } from "../../../spells/effect";

import { INK } from "./ink-colors";

/** The pool it leaves, with a shine that moves over it. */
export const ink = animate(
	{ width: 46, height: 46, anchor: [23, 23], frames: 4, rate: 3, loops: true },
	INK,
	(effect, frame) => {
		effect.mark(patch(20, "d", "c"));
		effect.mark(ball(12, -12, 3, 2.4, "c"), ball(-15, 10, 2.6, 2, "c"));
		effect.mark(ball(-6 + frame, -7, 4, 1.4, "a"), ball(6 - frame, 5, 3, 1, "b"));
	},
);

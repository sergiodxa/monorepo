/**
 * The ball of ink in the air. One of the effects of the monsters of the swamp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { INK } from "./ink-colors";

/** The ball of ink in the air. */
export const inkBall = animate(
	{ width: 20, height: 20, anchor: [10, 10], frames: 2, rate: 8, loops: true },
	INK,
	(effect, frame) => {
		effect.draw(
			ball(0, 0, 5.4 + frame * 0.4, 5.4 - frame * 0.4, "abc"),
			ball(-5, 3 - frame, 1.8, 1.6, "b"),
		);
	},
);

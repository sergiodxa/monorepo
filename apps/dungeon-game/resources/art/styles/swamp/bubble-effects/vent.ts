/**
 * The hole, whose rim breathes. One of the effects of the bubbles of the swamp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { GAS } from "./colors";

/** The hole, whose rim breathes. */
export const vent = animate(
	{ width: 24, height: 14, anchor: [12, 7], frames: 4, rate: 3, loops: true },
	GAS,
	(effect, frame) => {
		let open = 4.6 + (frame % 2) * 0.6;
		effect.draw(ball(0, 0, 8.4, 4.6, "mn"));
		effect.mark(ball(0, 0.4, open, 2.2, "o"), ball(-1 + frame, 0, 1, 0.8, "b"));
	},
);

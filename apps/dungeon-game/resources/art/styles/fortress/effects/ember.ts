/**
 * A coal in the air. One of the effects of the Fortress.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { IRON } from "./colors";

/** A coal in the air. */
export const ember = animate(
	{ width: 16, height: 16, anchor: [8, 8], frames: 2, rate: 12, loops: true },
	IRON,
	(effect, frame) => {
		effect.draw(ball(0, 0, 4, 3.6, "yrR"));
		effect.mark(ball(-1 + frame, -1, 1.4, 1.2, "w"));
	},
);

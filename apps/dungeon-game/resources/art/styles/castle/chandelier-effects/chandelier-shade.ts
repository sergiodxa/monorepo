/**
 * The shade it leaves on the floor, which tells where it would land. One of the effects of the chandeliers of
 * the castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { GOLD } from "./colors";

/** The shade it leaves on the floor, which tells where it would land. */
export const chandelierShade = animate(
	{ width: 52, height: 28, anchor: [26, 14], frames: 1, rate: 1, loops: true },
	GOLD,
	(effect) => {
		effect.mark(ball(0, 0, 16, 7.4, "D"), ball(0, 0, 11, 5, "d"));
	},
);

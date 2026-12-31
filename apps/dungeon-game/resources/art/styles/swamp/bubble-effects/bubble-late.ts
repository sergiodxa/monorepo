/**
 * The same one about to burst: brighter, with an orange rim, and shaking. One of the effects of the bubbles of
 * the swamp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { GAS } from "./colors";

/** The same one about to burst: brighter, with an orange rim, and shaking. */
export const bubbleLate = animate(
	{ width: 32, height: 32, anchor: [16, 16], frames: 2, rate: 14, loops: true },
	GAS,
	(effect, frame) => {
		let swell = 10.4 + frame;
		effect.draw(ball(0, 0, swell, swell, "r"), ball(0, 0, swell - 1.8, swell - 1.8, "e"));
		effect.mark(ball(-3.8, -4.2, 2.4, 1.8, "a"), ball(3.8, 3.6, 1.6, 1.4, "a"));
	},
);

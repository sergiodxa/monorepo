/**
 * A bubble that wobbles as it drifts. One of the effects of the bubbles of the swamp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { GAS } from "./colors";

/** A bubble that wobbles as it drifts. */
export const bubble = animate(
	{ width: 28, height: 28, anchor: [14, 14], frames: 4, rate: 5, loops: true },
	GAS,
	(effect, frame) => {
		let [wide, tall] = [
			[9, 9.6],
			[9.4, 9],
			[9.8, 8.6],
			[9.4, 9],
		][frame] as [number, number];
		effect.draw(ball(0, 0, wide, tall, "c"), ball(0, 0, wide - 1.4, tall - 1.4, "d"));
		effect.mark(ball(-3.4, -3.8, 2.2, 1.6, "a"), ball(3.6, 3.4, 1.4, 1.2, "b"));
	},
);

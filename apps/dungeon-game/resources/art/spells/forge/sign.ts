/**
 * The light on the floor where a sword is about to come down. One of the animations of the magic of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, ring } from "../effect";

import { FORGE } from "./colors";

/** The light on the floor where a sword is about to come down. */
export const sign = animate(
	{ width: 34, height: 24, anchor: [17, 12], frames: 4, rate: 12, loops: true },
	FORGE,
	(effect, frame) => {
		effect.mark(ring(14, 1.2, "g", 0.62, 9, frame / 36), ball(0, 0, 8, 5, "D"));
		effect.mark(ball(0, 0, 3 + (frame % 2), 1.8 + (frame % 2) * 0.6, "d"));
	},
);

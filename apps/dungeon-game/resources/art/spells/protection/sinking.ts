/**
 * A shield that goes back into it. One of the animations of the magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate } from "../effect";

import { PROTECTION } from "./colors";
import { drawStanding } from "./draw-standing";

/** A shield that goes back into it. */
export const sinking = animate(
	{ width: 28, height: 34, anchor: [14, 27], frames: 5, rate: 15, loops: false },
	PROTECTION,
	(effect, frame) => drawStanding(effect, 1 - (frame + 1) / 6),
);

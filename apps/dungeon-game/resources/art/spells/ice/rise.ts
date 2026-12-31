/**
 * The crystals that come out of the floor and close. One of the animations of the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ICE, animate } from "../effect";

import { drawPrison } from "./draw-prison";
import { PRISON } from "./prison";

/** The crystals that come out of the floor and close. */
export const rise = animate(
	{ ...PRISON, frames: 3, rate: 16, loops: false },
	ICE,
	(effect, frame) => drawPrison(effect, [0.3, 0.72, 1.08][frame]!, 0),
);

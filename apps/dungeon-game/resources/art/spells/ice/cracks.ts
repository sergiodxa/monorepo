/**
 * The cracks that run over the crystals just before they give way. One of the animations of the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ICE, animate } from "../effect";

import { drawPrison } from "./draw-prison";
import { PRISON } from "./prison";

/** The cracks that run over the crystals just before they give way. */
export const cracks = animate(
	{ ...PRISON, frames: 3, rate: 6, loops: false },
	ICE,
	(effect, frame) => drawPrison(effect, 1, [1, 3, 5][frame]!),
);

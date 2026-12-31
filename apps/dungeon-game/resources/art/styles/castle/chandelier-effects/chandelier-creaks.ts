/**
 * It swings from side to side, wider than any draught would have it. One of the effects of the chandeliers of
 * the castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate } from "../../../spells/effect";

import { GOLD } from "./colors";
import { drawHung } from "./draw-hung";

/** It swings from side to side, wider than any draught would have it. */
export const chandelierCreaks = animate(
	{ width: 60, height: 94, anchor: [30, 86], frames: 4, rate: 11, loops: true },
	GOLD,
	(effect, frame) => drawHung(effect, [-4, 0, 4, 0][frame]!, frame % 2),
);

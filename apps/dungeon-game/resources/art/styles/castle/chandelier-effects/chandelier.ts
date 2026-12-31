/**
 * The chandelier as it hangs still, with only its flames moving. One of the effects of the chandeliers of the
 * castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate } from "../../../spells/effect";

import { GOLD } from "./colors";
import { drawHung } from "./draw-hung";

/** The chandelier as it hangs still, with only its flames moving. */
export const chandelier = animate(
	{ width: 48, height: 94, anchor: [24, 86], frames: 2, rate: 5, loops: true },
	GOLD,
	(effect, frame) => drawHung(effect, 0, frame),
);

/**
 * What the Labyrinth leaves on its floor: the print of a hoof in the eight ways it can point, the statue anybody can
 * hide among, and the eyes that open in some of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { drawPrint } from "./effects/draw-print";
import { eyes } from "./effects/eyes";
import { statue } from "./effects/statue";

/** The effects of the labyrinth. */
export const LABYRINTH_EFFECTS: StyleEffects = {
	...Object.fromEntries(
		Array.from({ length: 8 }, (_, turn) => [`labyrinth/print-${turn}`, drawPrint(turn)]),
	),
	"labyrinth/statue": statue,
	"labyrinth/eyes": eyes,
};

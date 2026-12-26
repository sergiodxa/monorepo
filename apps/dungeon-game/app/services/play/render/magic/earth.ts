/**
 * How the earth is drawn in a room: the floor that opens before each spike, and the stone that comes up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BranchDrawing } from "./drawing";

import { burstAt, signOf } from "./drawing";

/** How earth draws what its spells do in a room. */
export const EARTH_DRAWING: BranchDrawing<"earth"> = {
	zones: {},
	falls: { spike: signOf("spikes/sign") },
	explosions: { rock: (event) => [burstAt("rock/explosion", event)] },
	standing: { "spikes/impact": "standing" },
};

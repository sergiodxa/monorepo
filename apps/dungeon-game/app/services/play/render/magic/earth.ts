/**
 * How the earth is drawn in a room: the floor that opens before each spike, the stone that comes up, and the
 * ground an earthquake shakes and cracks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { CRACKS, EARTHQUAKE } from "~/app/services/game/magic/branches/earth/balance";

import type { BranchDrawing } from "./drawing";

import { areaOf, burstAt, groundOf, signOf } from "./drawing";

/** How earth draws what its spells do in a room. */
export const EARTH_DRAWING: BranchDrawing<"earth"> = {
	zones: {
		quake: areaOf({
			name: "earthquake/area",
			radius: EARTHQUAKE.radius,
			wide: { name: "earthquake/wide", radius: EARTHQUAKE.wider },
			isFlat: true,
		}),
		crack: groundOf("earthquake/cracks", CRACKS.radius),
	},
	falls: { spike: signOf("spikes/sign") },
	explosions: { rock: (event) => [burstAt("rock/explosion", event)] },
	standing: { "spikes/impact": "standing" },
};

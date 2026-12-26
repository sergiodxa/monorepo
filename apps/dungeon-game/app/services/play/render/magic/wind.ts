/**
 * How the wind is drawn in a room: a whirlwind, a hurricane and the gales that leave it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GALE, HURRICANE, WHIRLWIND } from "~/app/services/game/magic/branches/wind/balance";

import type { BranchDrawing } from "./drawing";

import { areaOf } from "./drawing";

/** How wind draws what its spells do in a room. */
export const WIND_DRAWING: BranchDrawing<"wind"> = {
	zones: {
		whirlwind: areaOf({
			name: "whirlwind/area",
			radius: WHIRLWIND.radius,
			wide: { name: "whirlwind/wide", radius: WHIRLWIND.wider },
		}),
		hurricane: areaOf({ name: "hurricane/area", radius: HURRICANE.radius }),
		gale: areaOf({ name: "hurricane/gale", radius: GALE.radius }),
	},
	falls: {},
};

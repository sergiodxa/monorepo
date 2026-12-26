/**
 * How light is drawn in a room: a lit circle on the floor, and the burst that heals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HEALING, SANCTUARY } from "~/app/services/game/magic/branches/light/balance";

import type { BranchDrawing } from "./drawing";

import { areaOf, burstAt } from "./drawing";

/** The radius from which the light that heals has its larger drawing. */
const WIDE = (HEALING.radius + HEALING.wider) / 2;

/** How light draws what its spells do in a room. */
export const LIGHT_DRAWING: BranchDrawing<"light"> = {
	zones: {
		sanctuary: areaOf({
			name: "sanctuary/area",
			radius: SANCTUARY.radius,
			wide: { name: "sanctuary/wide", radius: SANCTUARY.wider },
			isFlat: true,
		}),
	},
	falls: {},
	explosions: {
		healing: (event) => [
			burstAt((event.radius ?? 0) > WIDE ? "healing/explosion" : "healing/impact", event),
		],
	},
	standing: { "healing/impact": "floor", "healing/explosion": "floor" },
	shines: { "healing/mended": null },
};

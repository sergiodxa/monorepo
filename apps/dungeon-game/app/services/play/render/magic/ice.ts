/**
 * How ice is drawn in a room: a storm of snow, the ice that closes around a foe, and what it leaves on the
 * floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellFall } from "~/app/services/game/magic/field";

import { BLIZZARD, PRISON } from "~/app/services/game/magic/branches/ice/balance";

import type { Brush, Standing } from "../scene";

import { drawEffectAt } from "../studio";

import type { BranchDrawing } from "./drawing";

import { areaOf, burstAt, groundOf } from "./drawing";

/** The radius from which a prison bursts with its larger drawing. */
const WIDE = 20;

/** The part of a prison that shows at a moment, and the moment it began at. */
function prisonAt(time: number, length: number): { name: string; time: number } {
	if (time < 3 / 16) return { name: "ice-prison/rise", time };
	if (length - time < 0.5) return { name: "ice-prison/cracks", time: 0.5 - (length - time) };
	return { name: "ice-prison/hold", time };
}

/** The ice around a foe. */
function prisonOf(brush: Brush, { length, radius, time, x, y }: SpellFall): Standing[] {
	let { name, ...play } = prisonAt(time, length);
	let size = Math.max(1, radius / PRISON.radius);
	return [{ y: y + 2, draw: () => void drawEffectAt(brush, name, { x, y }, { ...play, size }) }];
}

/** How ice draws what its spells do in a room. */
export const ICE_DRAWING: BranchDrawing<"ice"> = {
	zones: {
		blizzard: areaOf({
			name: "blizzard/area",
			radius: BLIZZARD.radius,
			wide: { name: "blizzard/wide", radius: BLIZZARD.wider },
		}),
		ice: groundOf("ice-prison/area", 30),
	},
	falls: { prison: { draw: prisonOf } },
	explosions: {
		"ice-prison": (event) => [
			burstAt((event.radius ?? 0) > WIDE ? "ice-prison/explosion" : "ice-prison/impact", event),
		],
	},
};

/**
 * How sound is drawn in a room: the floor that trembles before a boom, its rings as wide as they reach, and the
 * place where every blow rings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BOOM, RESONANCE } from "~/app/services/game/magic/branches/sound/balance";

import type { BranchDrawing } from "./drawing";

import { areaOf, burstAt, signOf } from "./drawing";

/** How sound draws what its spells do in a room. */
export const SOUND_DRAWING: BranchDrawing<"sound"> = {
	zones: {
		resonance: areaOf({
			name: "resonance/area",
			radius: RESONANCE.radius,
			wide: { name: "resonance/wide", radius: RESONANCE.wider },
			isFlat: true,
		}),
	},
	falls: { boom: signOf("boom/sign") },
	explosions: {
		boom: (event) => {
			let isWide = (event.radius ?? 0) > BOOM.radius;
			return [burstAt(isWide ? "boom/wide" : "boom/impact", event)];
		},
		resonance: (event) => [
			burstAt("resonance/explosion", event, (event.radius ?? RESONANCE.wider) / RESONANCE.wider),
		],
	},
};

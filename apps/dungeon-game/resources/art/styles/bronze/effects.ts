/**
 * What moves in the City of Bronze besides its belts: the light an owl holds on the floor, broken by the bars of its
 * lamps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, limb } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The colors of the light. */
const LAMP: Palette = { o: "#ffe9a000", a: "#fff4c84c", b: "#ffe08c5c", w: "#fffbe0c0" };

/** The effects of the style. */
export const BRONZE_EFFECTS: StyleEffects = {
	/** The circle of light, as wide as the beam, with four marks that turn on its rim. */
	"bronze/light": animate(
		{ width: 48, height: 48, anchor: [24, 24], frames: 6, rate: 8, loops: true },
		LAMP,
		(effect, frame) => {
			effect.mark(ball(0, 0, 21, 21, "b"));
			effect.mark(ball(0, 0, 15, 15, "a"));
			for (let mark = 0; mark < 4; mark++) {
				let angle = ((mark + frame / 6) * Math.PI) / 2;
				let at = (far: number, turn: number) =>
					[Math.cos(angle + turn) * far, Math.sin(angle + turn) * far] as const;
				effect.mark(limb([at(20, -0.32), at(20.6, 0), at(20, 0.32)], 1, 1, "w"));
			}
		},
	),
};

/**
 * What the detail of the Crypt and the things its monsters throw are drawn with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { ball, limb } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The colors of something as clear as the ice under it. */
const CLEAR = { w: "#ffffff", i: "#c8e8fc" };

/** The effects by name, each starting with `crypt/`. */
export const CRYPT_EFFECTS: StyleEffects = {
	/** The rim and the shine of a clear slime that waits, which is all that shows of it. */
	"crypt/clear-slime-hidden": animate(
		{ width: 32, height: 24, anchor: [16, 19], frames: 6, rate: 3, loops: true },
		CLEAR,
		(effect, frame) => {
			let tall = 13 + (frame < 3 ? frame : 6 - frame) * 0.5;
			let rim = [-10, -8, -4, 0, 4, 8, 10].map(
				(x) => [x, -tall * Math.sqrt(1 - (x / 10.6) ** 2)] as [number, number],
			);
			effect.mark(
				limb(rim, 0.6, 0.6, "i"),
				limb(
					[
						[-10, 0],
						[10, 0],
					],
					0.6,
					0.6,
					"i",
				),
			);
			effect.mark(ball(-4.4, -tall * 0.72, 2, 1.3, "w"));
		},
	),
};

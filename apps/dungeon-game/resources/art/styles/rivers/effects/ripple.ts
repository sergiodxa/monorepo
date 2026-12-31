/**
 * Rings over the lava, and the spines of a back that shows and sinks. One of the effects of the Rivers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { MOLTEN } from "./colors";

/** Rings over the lava, and the spines of a back that shows and sinks. */
export const ripple = animate(
	{ width: 36, height: 22, anchor: [18, 13], frames: 6, rate: 6, loops: true },
	MOLTEN,
	(effect, frame) => {
		let grown = 6 + frame * 1.6;
		for (let dot = 0; dot < 22; dot++) {
			let angle = (dot / 22) * Math.PI * 2;
			if ((dot + frame) % 5 === 0) continue;
			effect.mark(
				ball(
					Math.cos(angle) * grown,
					Math.sin(angle) * grown * 0.42,
					0.9,
					0.7,
					frame > 3 ? "R" : "y",
				),
			);
		}
		let up = Math.sin((frame / 6) * Math.PI) * 3;
		for (let [index, x] of [-5, 0, 5].entries())
			effect.draw(
				limb(
					[
						[x - 1.6, 1],
						[x + 0.4, -2 - up + Math.abs(index - 1)],
					],
					1.9,
					0.5,
					"k",
				),
			);
	},
);

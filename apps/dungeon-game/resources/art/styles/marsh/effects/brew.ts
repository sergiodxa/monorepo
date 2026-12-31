/**
 * The brew in the air: a green drop with the bubbles it leaves behind. One of the effects of the Marsh.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { SPORES } from "./colors";

/** The brew in the air: a green drop with the bubbles it leaves behind. */
export const brew = animate(
	{ width: 22, height: 24, anchor: [11, 14], frames: 4, rate: 10, loops: true },
	SPORES,
	(effect, frame) => {
		let wobble = Math.sin((frame / 4) * Math.PI * 2) * 0.7;
		effect.draw(ball(0, -2, 4.8 + wobble, 4.4 - wobble, "gqQ"));
		effect.mark(ball(-1.6, -3.6, 1.2, 1, "h"));
		for (let [index, x] of [-3.4, 0.4, 3.6].entries())
			effect.draw(
				ball(x, -8 - ((index * 2 + frame) % 4) * 1.2, 1.3 - index * 0.2, 1.3 - index * 0.2, "gq"),
			);
		effect.mark(
			limb(
				[
					[3, 0.6],
					[4.6, 3.4],
				],
				0.9,
				0.5,
				"q",
			),
		);
	},
);

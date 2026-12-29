/**
 * The slow bolts of a dark mage in the air: a knot of violet dark with a pale heart and a tail behind it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleEffects } from "../look";

import { ball, limb } from "../../creatures/figure";
import { animate, DARKNESS } from "../../spells/effect";

/** The effects of the Dark Mage. */
export const GLOOM_EFFECTS: StyleEffects = {
	"castle/gloom": animate(
		{ width: 34, height: 20, anchor: [22, 10], frames: 4, rate: 10, loops: true },
		DARKNESS,
		(effect, frame) => {
			let sway = [-1.4, 0, 1.4, 0][frame]!;
			effect.mark(
				limb(
					[
						[-18, sway],
						[-9, -sway],
						[0, 0],
					],
					0.8,
					5,
					"g",
				),
			);
			effect.draw(ball(1, 0, 5.4, 5.2, "PVK"));
			effect.mark(ball(1.6, -0.6, 2.6, 2.4, "p"), ball(2, -1, 1.2, 1.1, "w"));
		},
	),
};

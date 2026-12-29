/**
 * The blue flames a two-tailed cat throws from its tails, which burn backwards as they fly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, limb } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The blue of a flame that burns nothing. */
const GHOSTLY: Palette = {
	o: "#142458",
	w: "#ffffff",
	i: "#a8f4ff",
	j: "#48b4f8",
	J: "#2468d8",
	g: "#50b8ff70",
};

/** The effects of the Two-Tailed Cat. */
export const GHOST_FLAME_EFFECTS: StyleEffects = {
	"mountain/ghost-flame": animate(
		{ width: 32, height: 20, anchor: [21, 10], frames: 4, rate: 12, loops: true },
		GHOSTLY,
		(effect, frame) => {
			let sway = [-1.8, 0.6, 1.8, -0.6][frame]!;
			effect.mark(
				limb(
					[
						[-17, sway * 1.4],
						[-8, -sway],
						[0, 0],
					],
					0.5,
					5.4,
					"g",
				),
			);
			effect.draw(
				limb(
					[
						[-10 - (frame % 2) * 2, sway],
						[-4, -sway * 0.4],
						[1, 0],
					],
					0.8,
					4.4,
					"jJ",
				),
			);
			effect.mark(ball(1.4, 0, 3, 2.8, "i"), ball(2, -0.4, 1.4, 1.3, "w"));
		},
	),
};

/**
 * The thread a Spiderling hangs from, swaying, with a drop of silk at its end and its shadow under it. One of
 * the effects of the Loom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { SILKEN } from "./colors";

/** The thread a Spiderling hangs from, swaying, with a drop of silk at its end and its shadow under it. */
export const thread = animate(
	{ width: 20, height: 44, anchor: [10, 38], frames: 6, rate: 4, loops: true },
	SILKEN,
	(effect, frame) => {
		let sway = Math.sin((frame / 6) * Math.PI * 2) * 1.8;
		effect.mark(ball(0, 1, 5, 2, "k"));
		effect.mark(
			limb(
				[
					[0, -37],
					[sway * 0.3, -24],
					[sway, -11],
				],
				0.6,
				0.6,
				"b",
			),
			ball(sway, -10, 1.6, 2, "a"),
		);
	},
);

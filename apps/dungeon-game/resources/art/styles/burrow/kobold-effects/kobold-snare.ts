/**
 * A loop on the floor with its knot, and the end tied to a peg. One of the effects of the Kobold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball, curve, limb } from "../../../creatures/figure";
import { animate, ring } from "../../../spells/effect";

/** The colors of the rope and of the pegs that hold it. */
const ROPE: Palette = { o: "#2c1c1c", y: "#f0d890", Y: "#a88048", k: "#a87850", K: "#684430" };

/** A loop on the floor with its knot, and the end tied to a peg. */
export const koboldSnare = animate(
	{ width: 28, height: 20, anchor: [13, 10], frames: 1, rate: 1, loops: true },
	ROPE,
	(effect) => {
		effect.draw(ring(8, 1.6, "Y", 0.55));
		effect.mark(ring(8, 0.8, "y", 0.55, 14));
		effect.draw(
			limb(
				curve([
					[7, 1],
					[10, 3.6],
					[12, -1],
				]),
				0.7,
				0.7,
				"y",
			),
		);
		effect.draw(ball(7.4, 0.8, 1.5, 1.3, "yY"));
		effect.draw(
			limb(
				[
					[12, -4],
					[12.4, 1],
				],
				1.1,
				0.7,
				"kK",
			),
		);
	},
);

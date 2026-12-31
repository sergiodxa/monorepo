/**
 * A sword on its way down, with the light it tears from the air. One of the animations of the magic of the
 * forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { limb } from "../../creatures/figure";
import { animate } from "../effect";

import { FORGE } from "./colors";
import { sword } from "./sword";

/** A sword on its way down, with the light it tears from the air. */
export const dropping = animate(
	{ width: 20, height: 62, anchor: [10, 56], frames: 2, rate: 16, loops: true },
	FORGE,
	(effect, frame) => {
		for (let side of [-1, 0, 1]) {
			let top = -34 - (side === 0 ? 16 : 6) - frame * 3;
			effect.mark(
				limb(
					[
						[side * 3, -20],
						[side * 2.4, top],
					],
					side === 0 ? 1.6 : 0.8,
					0.3,
					side === 0 ? "h" : "g",
				),
			);
		}
		effect.draw(...sword([0, 0], 0, true));
	},
);

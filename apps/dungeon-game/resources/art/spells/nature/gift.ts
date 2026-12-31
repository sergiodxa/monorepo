/**
 * The strength of the stag around another animal: a ring of light on the floor and leaves that rise from it.
 * One of the animations of the magic of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate, around, ring } from "../effect";

import { NATURE } from "./colors";
import { leaf } from "./leaf";
import { tintOf } from "./tint-of";

/** The strength of the stag around another animal: a ring of light on the floor and leaves that rise from it. */
export const GIFT: Animation = animate(
	{ frames: 8, rate: 9, loops: true, width: 44, height: 44, anchor: [22, 34] },
	NATURE,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(ring(15, 1.2, frame % 4 < 2 ? "h" : "j", 0.45, 7, share / 7));
		for (let index = 0; index < 5; index++) {
			let climbs = (share + index / 5) % 1;
			let [x, y] = around(index / 5 + climbs * 0.3, 14, 0.45);
			effect.draw(
				...leaf(
					x,
					y - climbs * 22,
					climbs + index / 5,
					2.2 * Math.sin(climbs * Math.PI) + 0.4,
					tintOf(index, 3),
				),
			);
		}
	},
);

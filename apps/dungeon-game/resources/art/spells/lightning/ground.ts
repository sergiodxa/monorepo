/**
 * The floor a bolt left charged. One of the animations of the magic of lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { limb } from "../../creatures/figure";
import { LIGHTNING, animate, around, jagged, patch } from "../effect";

/** The floor a bolt left charged. */
export const ground = animate(
	{ width: 34, height: 34, anchor: [17, 17], frames: 4, rate: 12, loops: true },
	LIGHTNING,
	(effect, frame) => {
		effect.mark(patch(14, "D", "d"));
		for (let arc of [0, 1, 2]) {
			let turn = arc / 3 + frame * 0.23;
			let joints = jagged(around(turn, 3 + arc), around(turn + 0.17, 12), 3, 2.6, frame * 3 + arc);
			effect.draw(limb(joints, 0.8, 0.5, "y"));
			effect.mark(limb(joints, 0.4, 0.3, "w"));
		}
	},
);

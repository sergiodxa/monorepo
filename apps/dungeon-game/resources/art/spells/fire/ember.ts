/**
 * An ember on the floor: a coal that breathes under a flame low enough to walk over. One of the animations of
 * the magic of fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FIRE, animate, around, flame, patch } from "../effect";

import { FLAME } from "./flame";

/** An ember on the floor: a coal that breathes under a flame low enough to walk over. */
export const ember = animate(
	{ width: 26, height: 22, anchor: [13, 14], frames: 4, rate: 8, loops: true },
	FIRE,
	(effect, frame) => {
		effect.mark(patch(9, "d", "D"));
		for (let index = 0; index < 4; index++) {
			let [x, y] = around(index * 0.29 + 0.1, 2 + index * 1.4, 0.6);
			let beat = [0, 0.6, 1, 0.4][(frame + index) % 4]!;
			effect.draw(...flame([x, y + 2], 1.8 + beat, beat - 0.5, FLAME));
		}
	},
);

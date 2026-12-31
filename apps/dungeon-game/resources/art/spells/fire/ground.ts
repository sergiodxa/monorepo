/**
 * Fire that stays on the floor for a while, low enough to see who stands in it. One of the animations of the
 * magic of fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FIRE, animate, around, flame, patch, scatter } from "../effect";

import { FLAME } from "./flame";

/** Fire that stays on the floor for a while, low enough to see who stands in it. */
export const ground = animate(
	{ width: 66, height: 72, anchor: [33, 38], frames: 4, rate: 8, loops: true },
	FIRE,
	(effect, frame) => {
		effect.mark(patch(30, "d", "D"));
		let spots = Array.from({ length: 15 }, (_, index) =>
			around(index * 0.382, 4 + Math.sqrt(index / 15) * 22),
		).sort((one, other) => one[1] - other[1]);
		for (let [index, [x, y]] of spots.entries()) {
			let beat = (frame + index) % 4;
			effect.draw(
				...flame(
					[x, y + 3],
					2.6 + scatter(index, 5) * 1.6 + [0, 0.7, 1.1, 0.4][beat]!,
					[1, 0, -1, 0][beat]!,
					FLAME,
				),
			);
		}
	},
);

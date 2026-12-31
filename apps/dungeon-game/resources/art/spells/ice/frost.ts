/**
 * The cold on the floor around the being of ice: frost, its edge, and the snow that turns over it. One of the
 * animations of the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ICE, animate, around, patch, ring, scatter, splinter } from "../effect";

import { flake } from "./flake";

/** The cold on the floor around the being of ice: frost, its edge, and the snow that turns over it. */
export const frost = animate(
	{ width: 112, height: 112, anchor: [56, 56], frames: 6, rate: 6, loops: true },
	ICE,
	(effect, frame) => {
		effect.mark(patch(52, "D", "D"));
		effect.mark(ring(50, 1, "h", 1, 12, frame / 72));
		for (let index = 0; index < 16; index++) {
			let turn = index / 16 + scatter(index, 40) * 0.05 + frame / 96;
			let far = 16 + scatter(index, 41) * 30;
			let beat = (frame + index) % 6;
			effect.mark(...flake(around(turn, far), beat < 3 ? 0.9 + beat * 0.4 : 0.5));
		}
		for (let index = 0; index < 12; index++) {
			let turn = index / 12 + 0.03;
			effect.mark(
				...splinter(around(turn, 47), turn + 0.5, 4 + scatter(index, 42) * 3, 1, "h", "g"),
			);
		}
	},
);

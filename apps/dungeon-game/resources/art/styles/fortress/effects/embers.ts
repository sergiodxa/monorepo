/**
 * The coals of a patch as they catch fire and die. One of the effects of the Fortress.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, around, flame, scatter } from "../../../spells/effect";

import { IRON } from "./colors";

/** The coals of a patch as they catch fire and die. */
export const embers = animate(
	{ width: 64, height: 56, anchor: [32, 40], frames: 6, rate: 12, loops: false },
	IRON,
	(effect, frame) => {
		let force = [0.7, 1, 0.95, 0.75, 0.5, 0.25][frame]!;
		for (let index = 0; index < 6; index++) {
			let [x, y] = around(index / 6 + 0.04, 9 + scatter(index, 41) * 9, 0.6);
			effect.draw(
				...flame([x, y], (4 + scatter(index, 42) * 3) * force, (frame % 2) * 3 - 1.5, [
					"R",
					"r",
					"y",
					"w",
				]),
			);
		}
		effect.draw(...flame([0, 3], 9 * force, 1.5 - (frame % 2) * 3, ["R", "r", "y", "w"]));
	},
);

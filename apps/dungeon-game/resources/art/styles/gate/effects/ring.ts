/**
 * A ring of low flames around whoever opens it. One of the effects of the Gate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, around, flame } from "../../../spells/effect";

import { HELL } from "./colors";

/** A ring of low flames around whoever opens it. */
export const ring = animate(
	{ width: 128, height: 100, anchor: [64, 58], frames: 4, rate: 9, loops: true },
	HELL,
	(effect, frame) => {
		let flames = Array.from({ length: 14 }, (_, index) => around((index + 0.5) / 14, 48, 0.62));
		flames.sort((one, other) => one[1] - other[1]);
		for (let [index, [x, y]] of flames.entries()) {
			let size = 5 + ((index + frame) % 3) * 1.3;
			effect.draw(...flame([x, y], size, ((index + frame) % 2) * 4 - 2, ["R", "r", "y", "w"]));
		}
	},
);

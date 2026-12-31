/**
 * Roots with thorns that come out of the earth in a ring. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, curve, limb } from "../../creatures/figure";
import { animate, around, scatter } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";
import { EARTH } from "./earth-colors";

/** Roots with thorns that come out of the earth in a ring. */
export const roots = animate(BLOW, EARTH, (effect, frame) => {
	let up = [0.55, 1, 1, 0.75, 0.3][frame]!;
	effect.mark(ball(0, 1, BLOW_RADIUS * 0.9, BLOW_RADIUS * 0.8, "D"));
	let feet = Array.from({ length: 7 }, (_, index) => ({
		index,
		at: around(index / 7 + 0.05, index % 2 === 0 ? 13 : 7),
	}));
	for (let {
		at: [x, y],
		index,
	} of feet.sort((one, other) => one.at[1] - other.at[1])) {
		let tall = (13 + scatter(index, 3) * 9) * up;
		let lean = index % 2 === 0 ? 3 : -3;
		effect.draw(
			limb(
				curve([
					[x, y],
					[x - lean, y - tall * 0.5],
					[x + lean * 0.6, y - tall],
				]),
				2.6,
				0.5,
				"abc",
			),
			ball(x, y + 1, 3.4, 1.6, "bc"),
		);
	}
});

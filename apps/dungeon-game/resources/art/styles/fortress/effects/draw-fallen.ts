/**
 * A brazier on its side, with its mouth to where the blow sent it. One of the effects of the Fortress.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { IRON } from "./colors";

/** The way a toppled brazier lies, by the end of its name. */
const FALLS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] } as const;

/** A brazier on its side, with its mouth to where the blow sent it. */
export function drawFallen(way: keyof typeof FALLS) {
	let [across, down] = FALLS[way];
	return animate(
		{ width: 48, height: 40, anchor: [24, 24], frames: 1, rate: 1, loops: true },
		IRON,
		(effect) => {
			let mouth = [across * 8, down * 6 - 3] as const;
			let feet = [-across * 13, -down * 10 + 1] as const;
			for (let side of [-1, 0, 1])
				effect.draw(
					limb(
						[
							[-across * 2, -down * 2 - 2],
							[feet[0] + down * side * 6, feet[1] + across * side * 5],
						],
						1.5,
						1.1,
						"bc",
					),
				);
			effect.draw(ball(0, -3, 8, 7, "abc"));
			effect.draw(ball(...mouth, across === 0 ? 7 : 3.4, across === 0 ? 3 : 6, "k"));
			effect.mark(ball(mouth[0], mouth[1] + 1, 1.6, 1.4, "R"));
		},
	);
}

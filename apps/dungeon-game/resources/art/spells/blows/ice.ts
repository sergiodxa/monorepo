/**
 * Splinters of ice that stand up around the middle. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { ICE, animate, around, splinter } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";

/** Splinters of ice that stand up around the middle. */
export const ice = animate(BLOW, ICE, (effect, frame) => {
	let up = [0.6, 1.1, 1, 0.8, 0.4][frame]!;
	effect.mark(ball(0, 1, BLOW_RADIUS * 0.95, BLOW_RADIUS * 0.85, "g"));
	let feet = Array.from({ length: 8 }, (_, index) => around(index / 8, index % 2 === 0 ? 14 : 7));
	for (let [x, y] of feet.sort((one, other) => one[1] - other[1])) {
		let tall = 7 * up;
		effect.draw(...splinter([x, y - tall * 0.7], -0.25 + x * 0.004, tall, 2.6, "i", "j"));
	}
});

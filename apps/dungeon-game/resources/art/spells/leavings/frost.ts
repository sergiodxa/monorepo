/**
 * A sheet of ice with some short points at its edge. One of the things a breath leaves behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { ICE, animate, around, patch, splinter } from "../effect";

import { LYING } from "./lying";
import { RADIUS } from "./radius";

/** A sheet of ice with some short points at its edge. */
export const frost = animate(LYING, ICE, (effect, frame) => {
	effect.mark(patch(RADIUS, "g", "h"));
	for (let turn of [0.06, 0.4, 0.71]) {
		effect.mark(limb([around(turn, 3), around(turn + 0.04, 14)], 0.9, 0.4, "w"));
	}
	for (let index = 0; index < 5; index++) {
		let [x, y] = around((index + 0.3) / 5, 15);
		effect.draw(...splinter([x, y - 2], x * 0.006, 3.4, 1.8, "i", "j"));
	}
	let [x, y] = around(frame / 4 + 0.1, 9);
	effect.mark(ball(x, y, 1, 1, "w"));
});

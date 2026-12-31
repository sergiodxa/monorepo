/**
 * Shadow that swells and curls over the floor. One of the things a breath leaves behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { DARKNESS, animate, around, patch } from "../effect";

import { LYING } from "./lying";
import { RADIUS } from "./radius";

/** Shadow that swells and curls over the floor. */
export const shade = animate(LYING, DARKNESS, (effect, frame) => {
	effect.mark(patch(RADIUS, "G", "d"));
	for (let index = 0; index < 6; index++) {
		let turn = index / 6 + frame * 0.02;
		let size = 5 + Math.sin(((frame + index) / 4) * Math.PI * 2) * 1.2;
		let [x, y] = around(turn, 10);
		effect.mark(ball(x, y - 1, size, size * 0.8, "K"));
		effect.mark(ball(x - 1, y - 2.4, size * 0.5, size * 0.35, "V"));
	}
});

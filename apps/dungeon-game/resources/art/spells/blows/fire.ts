/**
 * Flames that open in a ring and leave smoke. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { FIRE, animate, around, flame, puffs } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";

/** Flames that open in a ring and leave smoke. */
export const fire = animate(BLOW, FIRE, (effect, frame) => {
	let share = frame / (BLOW.frames - 1);
	effect.mark(ball(0, 1, BLOW_RADIUS * 0.9, BLOW_RADIUS * 0.8, "D"));
	if (frame === 4) {
		effect.draw(...puffs(6, BLOW_RADIUS * 0.7, 3, "skK"));
		return;
	}
	for (let index of [0, 5, 1, 4, 2, 3]) {
		let [x, y] = around(index / 6 - 0.2, BLOW_RADIUS * (0.35 + share * 0.4));
		effect.draw(
			...flame([x, y * 0.8], [5, 6.4, 5.4, 3.4][frame]!, frame - 1, ["R", "r", "f", "w"]),
		);
	}
});

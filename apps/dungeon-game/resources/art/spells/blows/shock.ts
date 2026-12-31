/**
 * Lightning that runs over the floor from the middle of the blow. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { LIGHTNING, animate, around, ring } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";

/** Lightning that runs over the floor from the middle of the blow. */
export const shock = animate(BLOW, LIGHTNING, (effect, frame) => {
	let share = frame / (BLOW.frames - 1);
	let far = BLOW_RADIUS * (0.55 + share * 0.45);
	effect.mark(ring(far, 2.6 - share * 1.8, share < 0.7 ? "y" : "v", 1));
	for (let index = 0; index < 7; index++) {
		let turn = (index + frame * 0.4) / 7;
		let joints = [around(turn, far * 0.25), around(turn + 0.06, far * 0.6), around(turn, far)];
		if (frame < 4) effect.draw(limb(joints, 1.3, 0.6, index % 2 === 0 ? "y" : "v"));
	}
	if (frame < 2) effect.mark(ball(0, 0, 7 - frame * 3, 7 - frame * 3, "w"));
});

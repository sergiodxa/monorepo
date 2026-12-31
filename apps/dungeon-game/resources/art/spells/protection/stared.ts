/**
 * A place the gaze passes over: the light of the eyes on the floor, and the stone that climbs in it. One of
 * the animations of the magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, around, ring, scatter, splinter } from "../effect";

import { PROTECTION } from "./colors";

/** A place the gaze passes over: the light of the eyes on the floor, and the stone that climbs in it. */
export const stared = animate(
	{ width: 84, height: 84, anchor: [42, 44], frames: 9, rate: 14, loops: false },
	PROTECTION,
	(effect, frame) => {
		let share = (frame + 1) / 9;
		let far = 38 * Math.min(1, 0.45 + share * 0.8);
		let isFading = share > 0.65;
		if (share < 0.85) effect.mark(ball(0, 0, far, far * 0.94, isFading ? "E" : "e"));
		effect.mark(ring(far, 2.4 - share * 1.4, isFading ? "e" : "v", 0.94, 9, share * 0.08));
		for (let index = 0; index < 13; index++) {
			let [x, y] = around(scatter(index, 117), far * Math.sqrt(scatter(index, 118)) * 0.86, 0.94);
			let tall = 6.5 * Math.sin(Math.min(1, share * 1.1) * Math.PI) * (0.6 + scatter(index, 119));
			if (tall < 1) continue;
			effect.draw(...splinter([x, y - tall * 0.5], -0.25, tall, 1.9, "s", "M"));
		}
	},
);

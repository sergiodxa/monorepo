/**
 * A dome of lava pushing its crust up, with bubbles that break on it. One of the effects of the Rivers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

import { MOLTEN } from "./colors";

/** A dome of lava pushing its crust up, with bubbles that break on it. */
export const swell = animate(
	{ width: 32, height: 24, anchor: [16, 16], frames: 4, rate: 9, loops: true },
	MOLTEN,
	(effect, frame) => {
		let tall = 6 + (frame % 2);
		effect.draw(ball(0, -1, 11, tall, "rRk"));
		effect.mark(ball(0, -1.6, 7.4, tall - 2.4, "yr"));
		for (let bubble = 0; bubble < 3; bubble++) {
			let across = scatter(bubble, 31) * 14 - 7;
			let size = 1.2 + ((bubble + frame) % 4) * 0.6;
			effect.mark(ball(across, -3 - scatter(bubble, 32) * 2, size, size, bubble === 0 ? "w" : "y"));
		}
	},
);

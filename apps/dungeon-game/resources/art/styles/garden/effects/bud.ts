/**
 * A bud: shut, swollen, half open and open, a frame for each part of the warning. One of the effects of the
 * Garden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate, around } from "../../../spells/effect";

import { BRIAR } from "./briar-colors";

/** A bud: shut, swollen, half open and open, a frame for each part of the warning. */
export const bud = animate(
	{ width: 18, height: 18, anchor: [9, 10], frames: 4, rate: 1, loops: false },
	BRIAR,
	(effect, frame) => {
		if (frame < 2) {
			let size = 2 + frame * 1.2;
			effect.draw(ball(0, -1, size, size * 1.3, "pqr"));
			effect.mark(ball(0, size * 0.7, size * 0.9, 1, "b"));
			return;
		}
		let far = frame === 2 ? 2.6 : 4.2;
		for (let petal = 0; petal < 5; petal++) {
			let [x, y] = around(petal / 5 + 0.05, far, 0.86);
			effect.draw(ball(x, y - 1, 2.6, 2.4, frame === 2 ? "qqr" : "pqr"));
		}
		effect.draw(ball(0, -1, 2, 1.8, "y"));
	},
);

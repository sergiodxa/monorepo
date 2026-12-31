/**
 * The ground an earthquake leaves open: a crack with dust that climbs out of it. One of the animations of the
 * magic of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../creatures/figure";
import { EARTH, animate, around, jagged, patch, scatter } from "../effect";

/** The ground an earthquake leaves open: a crack with dust that climbs out of it. */
export const cracked = animate(
	{ width: 42, height: 42, anchor: [21, 21], frames: 6, rate: 9, loops: true },
	EARTH,
	(effect, frame) => {
		effect.mark(patch(18, "D", "d"));
		for (let index = 0; index < 5; index++) {
			let end = around((index + 0.2) / 5, 13 + scatter(index, 61) * 3);
			effect.mark(limb(jagged([0, 0], end, 4, 3.4, index), 2.4, 0.6, "K"));
			let lit = around((index + 0.2) / 5, 6);
			effect.mark(ball(lit[0], lit[1] + 1.6, 1.4, 0.5, "h"));
		}
		for (let index = 0; index < 5; index++) {
			let climb = (frame / 6 + index * 0.382) % 1;
			let [x, y] = around(index / 5 + 0.1, 9);
			effect.mark(ball(x, y - climb * 9, 2.4 * (1 - climb) + 0.6, 2 * (1 - climb) + 0.5, "g"));
			if (index % 2 === 0) effect.draw(ball(x, y - Math.sin(climb * Math.PI) * 5, 1.2, 1, "er"));
		}
	},
);

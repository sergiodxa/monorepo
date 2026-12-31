/**
 * The eyes of the one that is no statue, which open now and then. One of the effects of the Labyrinth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The eyes of the one that is no statue, which open now and then. */
export const eyes = animate(
	{ width: 20, height: 12, anchor: [10, 6], frames: 24, rate: 10, loops: true },
	{ o: "#5c1420", a: "#ff5030", w: "#ffd880" },
	(effect, frame) => {
		let open = [0, 4, 5, 6].includes(frame) ? 0.4 : 1;
		if (frame > 17) return;
		for (let side of [-1, 1])
			effect.mark(ball(side * 2.8, 0, 1.7, open, "a"), ball(side * 2.4, 0, 0.7, open * 0.7, "w"));
	},
);

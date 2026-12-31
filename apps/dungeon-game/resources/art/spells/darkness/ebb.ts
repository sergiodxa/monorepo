/**
 * The shade that opens under somebody the eclipse hurts, and that takes their strength away. One of the
 * animations of the magic of darkness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { DARKNESS, animate, rays, ring, scatter } from "../effect";

/** The shade that opens under somebody the eclipse hurts, and that takes their strength away. */
export const ebb = animate(
	{ width: 36, height: 44, anchor: [18, 30], frames: 6, rate: 14, loops: false },
	DARKNESS,
	(effect, frame) => {
		let share = frame / 5;
		if (frame < 3) effect.draw(...rays(9, 0, 15 - frame * 2, 2.6 - frame * 0.6, "P", frame * 0.3));
		effect.mark(
			ring(8 + share * 8, 2.4 - share * 1.4, share > 0.6 ? "g" : "p"),
			ball(0, 0, 8 * (1 - share), 8 * (1 - share), "K"),
		);
		for (let index = 0; index < 7; index++) {
			let x = (index - 3) * 4 + Math.sin(share * 5 + index) * 1.6;
			let up = share * (12 + scatter(index, 69) * 13);
			let size = (2.4 - share * 1.7) * (0.7 + scatter(index, 70) * 0.5);
			effect.draw(
				ball(x, 6 - scatter(index, 71) * 9 - up, size, size * 1.3, index % 2 === 0 ? "pV" : "PK"),
			);
		}
	},
);

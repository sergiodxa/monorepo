/**
 * The venom that splashes where the dart lands. One of the animations of the magic of darkness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { DARKNESS, animate, around, puffs, rays, scatter } from "../effect";

/** The venom that splashes where the dart lands. */
export const splash = animate(
	{ width: 34, height: 34, anchor: [17, 17], frames: 5, rate: 16, loops: false },
	DARKNESS,
	(effect, frame) => {
		let share = frame / 4;
		if (frame === 0) {
			effect.draw(...rays(7, 0, 12, 2.4, "P"), ball(0, 0, 6, 6, "np"));
			return;
		}
		if (frame < 4) effect.mark(...puffs(6, 4 + share * 8, 4.6 - share * 2.6, "hg", share));
		for (let index = 0; index < 8; index++) {
			let [x, y] = around((index + scatter(index, 61) * 0.5) / 8, 5 + Math.sqrt(share) * 10);
			let size = (2.3 - share * 1.5) * (0.7 + scatter(index, 62) * 0.5);
			effect.draw(ball(x, y + share * 3, size, size, index % 3 === 0 ? "p" : "nN"));
		}
	},
);

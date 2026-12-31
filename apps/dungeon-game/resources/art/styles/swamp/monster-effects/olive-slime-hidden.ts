/**
 * Two small eyes over the mud, which blink now and then. One of the effects of the monsters of the swamp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of the mud, and of the eyes in it. */
const MUD: Palette = { o: "#1c1a18", m: "#7c8c44", n: "#444c30", w: "#fff8d0", k: "#1c1a18" };

/** Two small eyes over the mud, which blink now and then. */
export const oliveSlimeHidden = animate(
	{ width: 28, height: 16, anchor: [14, 10], frames: 8, rate: 4, loops: true },
	MUD,
	(effect, frame) => {
		effect.mark(ball(0, 1, 11, 4, "n"), ball(-1, 0.4, 8, 2.6, "m"));
		for (let x of [-3.4, 3.4]) {
			if (frame === 6) effect.mark(ball(x, -1.2, 2, 0.8, "k"));
			else {
				effect.draw(ball(x, -1.6, 2.2, 2.2, "w"));
				effect.mark(ball(x + (frame < 3 ? -0.5 : 0.5), -1.5, 0.9, 1.2, "k"));
			}
		}
	},
);

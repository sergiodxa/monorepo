/**
 * The plates that close around whoever hardens. One of the animations of the magic of the body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { animate, ring } from "../effect";

import { BODY } from "./colors";
import { PLATES, plate } from "./plate";

/** The plates that close around whoever hardens. */
export const closing = animate(
	{ width: 72, height: 64, anchor: [36, 46], frames: 7, rate: 16, loops: false },
	BODY,
	(effect, frame) => {
		let share = frame / 6;
		let away = 1 + (1 - Math.min(1, share * 1.5)) * 1.3;
		for (let [x, y] of PLATES) {
			let at: Point = [x * away, -11 + (y + 11) * away];
			let size = 4.8 - share * 0.8;
			effect.draw(plate(at, size, share > 0.6 ? "r" : "S"));
			effect.mark(plate([at[0] - 0.8, at[1] - 0.8], size * 0.55, share > 0.6 ? "w" : "s"));
		}
		if (share > 0.6) effect.mark(ring(8 + share * 14, 1.8, "h", 0.5));
	},
);

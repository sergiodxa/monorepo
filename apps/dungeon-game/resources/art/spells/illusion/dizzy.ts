/**
 * What turns over the head of whoever takes a friend for a foe. One of the animations of the magic of
 * illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around } from "../effect";

import { ILLUSION } from "./colors";

/** What turns over the head of whoever takes a friend for a foe. */
export const DIZZY: Animation = animate(
	{ frames: 8, rate: 12, loops: true, width: 24, height: 14, anchor: [12, 7] },
	ILLUSION,
	(effect, frame) => {
		for (let spark = 0; spark < 3; spark++) {
			let [x, y] = around((spark + frame / 8) / 3, 8, 0.4);
			effect.draw(ball(x, y, 2, 2, spark === 0 ? "c" : "p"));
			effect.mark(ball(x - 0.5, y - 0.5, 0.7, 0.7, "w"));
		}
	},
);

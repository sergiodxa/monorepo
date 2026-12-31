/**
 * The turn of a gust the messenger comes and goes in: two curls of light and a feather. One of the animations
 * of the magic of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { curve, limb } from "../../creatures/figure";
import { animate, around } from "../effect";

import { PORTAL } from "./colors";
import { feather } from "./feather";

/** The turn of a gust the messenger comes and goes in: two curls of light and a feather. */
export const whoosh: Animation = animate(
	{ width: 48, height: 50, anchor: [24, 40], frames: 6, rate: 18, loops: false },
	PORTAL,
	(effect, frame) => {
		let share = frame / 5;
		for (let half of [0, 1]) {
			let curl = Array.from({ length: 7 }, (_, step): Point => {
				let [x, y] = around(half / 2 + share * 0.7 + step * 0.06, 6 + share * 13, 0.45);
				return [x, y - 3 - step * 3.4];
			});
			effect.mark(limb(curve(curl), 0.4, 2.2 * (1.1 - share), half === 0 ? "b" : "h"));
		}
		if (frame < 5)
			effect.draw(...feather([-6 + share * 14, -22 + share * 12], 0.62, 8 - share * 3));
	},
);

/**
 * The light that runs over a door as somebody goes through it. One of the animations of the magic of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around } from "../effect";

import { PORTAL } from "./colors";
import { DOOR } from "./draw-door";

/** The light that runs over a door as somebody goes through it. */
export const ripple: Animation = animate(
	{ width: 54, height: 58, anchor: [27, 47], frames: 6, rate: 18, loops: false },
	PORTAL,
	(effect, frame) => {
		let share = frame / 5;
		let middle = -DOOR.high;
		let edge =
			(grown: number, width: number, key: string): Shape =>
			(x, y) => {
				let far = Math.hypot(x / (DOOR.wide * grown), (y - middle) / (DOOR.tall * grown));
				return far <= 1 && far >= 1 - width ? key : null;
			};
		effect.mark(edge(0.9 + share * 0.55, 0.16 * (1.1 - share), "w"));
		effect.mark(edge(0.7 + share * 0.5, 0.12 * (1.1 - share), "h"));
		for (let spark = 0; spark < 9; spark++) {
			let [x, y] = around(spark / 9 + 0.04, 9 + share * 14, 1.1);
			let grown = 1.5 * (1.1 - share);
			effect.mark(ball(x, y + middle, grown, grown, spark % 2 === 0 ? "b" : "y"));
		}
	},
);

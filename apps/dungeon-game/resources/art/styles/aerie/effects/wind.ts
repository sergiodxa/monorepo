/**
 * One curl of wind going to the right, which grows, runs and thins out. One of the effects of the Aerie.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of the wind. */
const WIND: Palette = { w: "#ffffffd0", a: "#c8ecffa0", b: "#90ccf060" };

/** One curl of wind going to the right, which grows, runs and thins out. */
export const wind = animate(
	{ width: 44, height: 16, anchor: [22, 8], frames: 4, rate: 10, loops: true },
	WIND,
	(effect, frame) => {
		let from = -18 + frame * 3;
		let long = [16, 24, 26, 18][frame]!;
		effect.mark(
			limb(
				[
					[from, 1.4],
					[from + long * 0.5, 0],
					[from + long, 1],
				],
				0.5,
				1.5,
				frame === 3 ? "a" : "w",
			),
			limb(
				[
					[from + 3, -4],
					[from + long * 0.62, -5],
				],
				0.5,
				1,
				"a",
			),
			limb(
				[
					[from + 2, 5],
					[from + long * 0.7, 4.4],
				],
				0.5,
				1,
				"b",
			),
			limb(
				[
					[from + long, 1],
					[from + long + 3, -1.4],
					[from + long + 1, -4.4],
					[from + long - 2.4, -3.2],
				],
				1.4,
				0.6,
				frame === 3 ? "b" : "w",
			),
		);
	},
);

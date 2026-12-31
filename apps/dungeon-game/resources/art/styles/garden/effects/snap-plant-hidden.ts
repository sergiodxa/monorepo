/**
 * A trap shut tight between its leaves, that swallows now and then. One of the effects of the Garden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball, flat, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of a closed trap among its leaves. */
const TRAP: Palette = {
	o: "#1d1626",
	a: "#b0e070",
	b: "#5ca850",
	c: "#2f6850",
	e: "#c84c88",
	f: "#702858",
	w: "#fff8dc",
};

/** A trap shut tight between its leaves, that swallows now and then. */
export const snapPlantHidden = animate(
	{ width: 36, height: 26, anchor: [18, 20], frames: 12, rate: 6, loops: true },
	TRAP,
	(effect, frame) => {
		let swell = [0, 0.5, 1, 0.4][frame] ?? 0;
		for (let side of [-1, 1])
			effect.draw(
				flat(
					[
						[0, 1],
						[side * 8, -6.4],
						[side * 14, -2.4],
						[side * 9, 2],
					],
					side < 0 ? "b" : "c",
				),
			);
		effect.draw(ball(0, -5 - swell * 0.6, 6.4 + swell, 6.4 + swell, "abc"));
		effect.mark(
			limb(
				[
					[-5.4, -6],
					[0, -4],
					[5.4, -6],
				],
				0.9,
				0.9,
				"f",
			),
		);
		for (let x of [-3.4, 0, 3.4]) effect.mark(ball(x, -4 - Math.abs(x) * 0.3, 0.8, 1.3, "w"));
		effect.draw(
			flat(
				[
					[-9, 2.4],
					[-4, -3],
					[2, 2.6],
				],
				"a",
			),
			flat(
				[
					[-1, 2.6],
					[5, -2.4],
					[10, 2.4],
				],
				"b",
			),
		);
	},
);

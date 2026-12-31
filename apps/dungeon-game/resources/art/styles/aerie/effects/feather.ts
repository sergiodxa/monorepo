/**
 * A long feather with its point ahead, turned by the room to where it goes. One of the effects of the Aerie.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { flat, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of a feather, those of the harpy that threw it. */
const FEATHER: Palette = {
	o: "#1c1830",
	a: "#a8e4ff",
	b: "#4c98d8",
	c: "#285090",
	w: "#ffffff",
	y: "#ffd890",
};

/** A long feather with its point ahead, turned by the room to where it goes. */
export const feather = animate(
	{ width: 26, height: 14, anchor: [14, 7], frames: 2, rate: 14, loops: true },
	FEATHER,
	(effect, frame) => {
		let flutter = frame === 0 ? 0 : 0.8;
		effect.draw(
			flat(
				[
					[9, 0],
					[3, -3.4 - flutter],
					[-7, -3],
					[-9, 0],
					[-6, 3.2],
					[3, 2.8 + flutter],
				],
				"b",
			),
		);
		effect.mark(
			flat(
				[
					[8, -0.4],
					[3, -2.6 - flutter],
					[-6, -2.2],
					[-7, -0.4],
				],
				"a",
			),
			limb(
				[
					[-11, 0],
					[7, 0],
				],
				0.8,
				0.5,
				"w",
			),
		);
	},
);

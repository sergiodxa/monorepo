/**
 * What the giants of the lair throw, while it is in the air.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { flat, limb } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The colors of the ice, those of the giant itself. */
const BLOCK: Palette = {
	o: "#1d1626",
	a: "#d8f4fc",
	b: "#88b8dc",
	c: "#4c74a8",
	w: "#ffffff",
};

/** The effects by name, each starting with `lair/`. */
export const LAIR_EFFECTS: StyleEffects = {
	/** The block a giant throws, which stands as cover once it lands. */
	"lair/block": animate(
		{ width: 32, height: 32, anchor: [16, 16], frames: 1, rate: 1, loops: true },
		BLOCK,
		(effect) => {
			effect.draw(
				flat(
					[
						[-9, 3],
						[-8, -6],
						[-1, -9],
						[8, -6],
						[9, 4],
						[3, 9],
						[-5, 8],
					],
					"b",
				),
				flat(
					[
						[-8, -6],
						[-1, -9],
						[5, -7],
						[-1, -2],
					],
					"a",
				),
				flat(
					[
						[8, -6],
						[9, 4],
						[3, 9],
						[2, 0],
					],
					"c",
				),
			);
			effect.mark(
				limb(
					[
						[-6, 1],
						[-3, 4],
					],
					0.7,
					0.6,
					"w",
				),
			);
		},
	),
};

/**
 * What the Harpies' Nest and its monsters are drawn with: the feather a harpy throws and the wind of the lanes and
 * of the wings of a griffin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { flat, limb } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The colors of a feather, those of the harpy that threw it. */
const FEATHER: Palette = {
	o: "#1c1830",
	a: "#a8e4ff",
	b: "#4c98d8",
	c: "#285090",
	w: "#ffffff",
	y: "#ffd890",
};

/** The colors of the wind. */
const WIND: Palette = { w: "#ffffffd0", a: "#c8ecffa0", b: "#90ccf060" };

/** The effects. */
export const AERIE_EFFECTS: StyleEffects = {
	/** A long feather with its point ahead, turned by the room to where it goes. */
	"aerie/feather": animate(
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
	),
	/** One curl of wind going to the right, which grows, runs and thins out. */
	"aerie/wind": animate(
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
	),
};

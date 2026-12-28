/**
 * What the Empty Armor throws: its own gauntlet, turning over itself on the way out and back, with a trail of the
 * light that moves it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { limb } from "../../creatures/figure";
import { animate, around } from "../../spells/effect";

import { gauntlet } from "./empty-armor";

/** The colors of the plates and of the light inside them. */
const PLATES: Palette = {
	o: "#1d1626",
	a: "#e8e4d4",
	b: "#a09c98",
	c: "#5c5868",
	y: "#e8b858",
	Y: "#94683c",
	l: "#88fff090",
	L: "#88fff050",
};

/** The effects of the Empty Armor. */
export const EMPTY_ARMOR_EFFECTS: StyleEffects = {
	/** The gauntlet by its middle, a quarter of a turn on each frame. */
	"castle/empty-armor-gauntlet": animate(
		{ width: 28, height: 28, anchor: [14, 14], frames: 4, rate: 14, loops: true },
		PLATES,
		(effect, frame) => {
			let turn = frame / 4;
			for (let side of [0, 0.5])
				for (let [index, key] of ["L", "l"].entries())
					effect.mark(
						limb(
							[0.3, 0.2, 0.1].map((back) => around(turn + side - back, 10 - index)),
							0.3,
							1.5 - index * 0.6,
							key,
						),
					);
			effect.draw(...gauntlet(around(turn, 3), frame * 90 - 90));
		},
	),
};

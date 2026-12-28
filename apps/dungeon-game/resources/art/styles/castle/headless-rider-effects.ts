/**
 * What the Headless Rider lets go of: its lantern head on its way across the room, turning so that its face comes
 * around, with the light of its flame behind it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, pixels } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** The colors of the iron and of its light. */
const LANTERN: Palette = {
	o: "#1d1626",
	m: "#98a4c4",
	n: "#5c6890",
	N: "#363c60",
	y: "#e4ff60",
	L: "#a0e05090",
	l: "#a0e05048",
};

/** The face from the front, from each side as it turns, and the slits behind. */
const FACES = [
	["yy.....yy", "yyy...yyy", ".yy...yy.", ".........", "y.y.y.y.y", "yyyyyyyyy", ".yyy.yyy."],
	[".....yy..", ".....yyy.", "......yy.", ".........", "....y.y.y", "....yyyyy", ".....yyy."],
	[".y..y..y.", ".y..y..y.", ".y..y..y.", ".y..y..y.", ".y..y..y.", ".y..y..y.", ".y..y..y."],
	["..yy.....", ".yyy.....", ".yy......", ".........", "y.y.y....", "yyyyy....", ".yyy....."],
] as const;

/** The effects of the Headless Rider. */
export const HEADLESS_RIDER_EFFECTS: StyleEffects = {
	/** The lantern on its way, there and back. */
	"castle/headless-rider-lantern": animate(
		{ width: 32, height: 32, anchor: [16, 16], frames: 4, rate: 12, loops: true },
		LANTERN,
		(effect, frame) => {
			let swell = frame % 2 === 0 ? 0 : 0.8;
			effect.mark(ball(0, 0, 14 + swell, 14 + swell, "l"), ball(0, 0, 11 + swell, 11 + swell, "L"));
			effect.draw(ball(0, -8, 2.6, 2.6, "n"));
			effect.draw(
				flat(
					[
						[-6, -4],
						[6, -4],
						[7, 7],
						[-7, 7],
					],
					"N",
				),
				flat(
					[
						[-8, -3],
						[-3, -8],
						[3, -8],
						[8, -3],
					],
					"m",
				),
				flat(
					[
						[1, -8],
						[3, -8],
						[8, -3],
						[3, -3],
					],
					"n",
				),
			);
			effect.mark(pixels(FACES[frame]!, -4.5, -1.5));
		},
	),
};

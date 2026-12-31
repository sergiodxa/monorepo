/**
 * The icon of the shield of steel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The steel shield, blue with a golden cross. */
export const STEEL_SHIELD_ICON = Bitmap.parse(
	[
		"oooooo....oooooo",
		"obbbbboooobbbbAo",
		"obggggbbbbggggAo",
		"obgggggrrgggggAo",
		"obgggggrrggggGAo",
		"obgggggrrggggGAo",
		"obgrrrrrrrrrrGAo",
		"obgrrrrrrrrrrGAo",
		"obgggggrrggggGAo",
		".obggggrrgggGAo.",
		".obggggrrgggGAo.",
		"..obgggrrggGAo..",
		"...obggrrgGAo...",
		"....obgrrGAo....",
		".....obbAAo.....",
		"......oooo......",
	],
	{
		palettes: {
			default: {
				o: EDGE,
				b: "#ffffff",
				a: "#c8dcf8",
				A: "#a8c0e0",
				g: "#4878d0",
				G: "#2c4c98",
				r: "#ffd048",
			},
		},
	},
);

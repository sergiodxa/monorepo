/**
 * The gem that opens a piece of gear to a new power.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../icon-lines";

/** A bit of the dungeon's wall with its vein still awake: a wide cut stone held in dark rock. */
export const GEM = Bitmap.parse(
	[
		"................",
		"................",
		".....oooooo.....",
		"...oogggggGoo...",
		"..ogGooooooGGo..",
		".ogGowwxxxyoGGo.",
		".oGowwxxxxyyoGo.",
		"ogGowwwxxyyyoGGo",
		"oGowxxxxxyyyzoGo",
		"oGGoyxxxyyyzoGGo",
		".oGGoyyxyyzoGGo.",
		".ooGGoyyyzoGGoo.",
		"...oGGoyzoGGo...",
		"....ooGooGoo....",
		"......oooo......",
		"................",
	],
	{
		palettes: {
			default: {
				o: EDGE,
				g: "#8a7a94",
				G: "#544660",
				w: "#fff0fa",
				x: "#ff80c8",
				y: "#d83c98",
				z: "#8a1c68",
			},
		},
	},
);

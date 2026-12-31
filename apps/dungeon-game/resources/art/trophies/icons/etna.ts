/**
 * The icon of the hammer of Etna.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The colors of the icon. */
const PALETTES = {
	default: {
		edge: EDGE,
		flash: "#fff4b8",
		flame: "#ffc040",
		lava: "#f06028",
		"light rock": "#a89098",
		rock: "#6c5864",
		"dark rock": "#40323e",
		wood: "#c88850",
		"dark wood": "#7c4c2c",
		band: "#e04838",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	o: "edge",
	w: "flash",
	y: "flame",
	r: "lava",
	n: "light rock",
	m: "rock",
	M: "dark rock",
	h: "wood",
	H: "dark wood",
	b: "band",
} as const;

/** A hammer of black rock, open by the lava inside of it. */
export const ETNA_ICON = Bitmap.parse(
	[
		".......oo.......",
		"......oywo......",
		".....oyrrro.....",
		"....onnyrMMo....",
		"...onnmryMMMo...",
		"..onnmmyrmMMMo..",
		".onnmmmmrymmMMo.",
		".onnmmmmmrmmMMo.",
		".onmmmmmmymmMMo.",
		"..ooooohHoooooo.",
		"......ohHo......",
		"......ohHo......",
		"......obbo......",
		"......ohHo......",
		"......ohHo......",
		".......oo.......",
	],
	{ palettes: PALETTES, keys: KEYS },
);

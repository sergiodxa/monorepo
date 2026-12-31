/**
 * How `neighbor-8` is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { MONOCLE } from "./pieces/monocle";
import { MOUSTACHE } from "./pieces/moustache";
import { WAISTCOAT } from "./pieces/waistcoat";

/** Their look and what they wear. */
export const NEIGHBOR_8: Costume = {
	look: {
		hair: "cropped",
		hairColor: "gray",
		skin: "light",
		eyes: "brown",
		cloth: "cream",
		paint: null,
	},
	pieces: [WAISTCOAT, MOUSTACHE, MONOCLE],
	colors: {
		f: "#ffffff",
		F: "#c8c0b0",
		d: "#287860",
		D: "#184c44",
		r: "#a83848",
		G: "#f8d050",
		g: "#403440",
		y: "#403440",
		L: "#fff4ea",
	},
	isBald: true,
};

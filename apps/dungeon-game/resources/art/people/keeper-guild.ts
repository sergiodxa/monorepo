/**
 * How `keeper-guild` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { MONOCLE } from "./pieces/monocle";
import { MOUSTACHE } from "./pieces/moustache";
import { QUILL } from "./pieces/quill";
import { WAISTCOAT } from "./pieces/waistcoat";

/** Their look and what they wear. */
export const KEEPER_GUILD: Costume = {
	look: {
		hair: "cropped",
		hairColor: "black",
		skin: "light",
		eyes: "gray",
		cloth: "white",
		paint: null,
	},
	pieces: [WAISTCOAT, MOUSTACHE, MONOCLE, QUILL],
	colors: {
		f: "#ffffff",
		F: "#b8c0dc",
		d: "#a83848",
		D: "#701c34",
		r: "#28222c",
		G: "#f8d050",
		g: "#403440",
		y: "#403440",
	},
};

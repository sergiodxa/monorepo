/**
 * How Clerk is put together, in the town and in the dungeon: the look and the clothes of a character, and the pieces
 * over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { QUILL } from "./pieces/quill";
import { WAISTCOAT } from "./pieces/waistcoat";

/** Their look and what they wear. */
export const CLERK: Costume = {
	look: {
		hair: "ponytail",
		hairColor: "red",
		skin: "tan",
		eyes: "green",
		cloth: "white",
		paint: null,
	},
	pieces: [WAISTCOAT, QUILL],
	colors: {
		f: "#ffffff",
		F: "#b8c0dc",
		d: "#a83848",
		D: "#701c34",
		r: "#28222c",
		G: "#f8d050",
	},
};

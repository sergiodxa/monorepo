/**
 * How Banker is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { GLASSES } from "./pieces/glasses";
import { WAISTCOAT } from "./pieces/waistcoat";

/** Their look and what they wear. */
export const BANKER: Costume = {
	look: {
		hair: "curly",
		hairColor: "black",
		skin: "dark",
		eyes: "brown",
		cloth: "white",
		paint: null,
	},
	pieces: [WAISTCOAT, GLASSES],
	colors: {
		f: "#ffffff",
		F: "#b8c0dc",
		d: "#b87820",
		D: "#784810",
		r: "#28222c",
		G: "#f8f0d8",
	},
};

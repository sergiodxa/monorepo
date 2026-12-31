/**
 * How `keeper-bank` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { GLASSES } from "./pieces/glasses";
import { WAISTCOAT } from "./pieces/waistcoat";

/** Their look and what they wear. */
export const KEEPER_BANK: Costume = {
	look: {
		hair: "long",
		hairColor: "gray",
		skin: "tan",
		eyes: "blue",
		cloth: "blue-bronze",
		paint: null,
	},
	pieces: [WAISTCOAT, GLASSES],
	colors: {
		f: "#ffffff",
		F: "#b8c0dc",
		d: "#3858a0",
		D: "#243870",
		r: "#e0b040",
		G: "#f8d050",
	},
};

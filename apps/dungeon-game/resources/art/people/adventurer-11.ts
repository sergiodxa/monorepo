/**
 * How `adventurer-11` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { KITE } from "./pieces/kite";
import { STRAPS } from "./pieces/straps";

/** Their look and what they wear. */
export const ADVENTURER_11: Costume = {
	look: {
		hair: "tousled",
		hairColor: "black",
		skin: "brown",
		eyes: "brown",
		cloth: "white",
		paint: null,
	},
	pieces: [KITE, STRAPS],
	colors: { t: "#e05848", T: "#982c34", f: "#f8e8b0", w: "#f8f4e8", d: "#3880b8" },
};

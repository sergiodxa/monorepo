/**
 * How Porter is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { MOUSTACHE } from "./pieces/moustache";
import { STRAPS } from "./pieces/straps";

/** Their look and what they wear. */
export const PORTER: Costume = {
	look: {
		hair: "cropped",
		hairColor: "gray",
		skin: "brown",
		eyes: "brown",
		cloth: "gray",
		paint: null,
	},
	pieces: [STRAPS, MOUSTACHE],
	colors: { d: "#784828", D: "#503018" },
	hasTrousers: true,
};

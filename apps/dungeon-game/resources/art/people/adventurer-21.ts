/**
 * How `adventurer-21` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { FISH_IN_HAND } from "./pieces/fish-in-hand";
import { HEADBAND } from "./pieces/headband";
import { STRIPES } from "./pieces/stripes";
import { TRIDENT_IN_HAND } from "./pieces/trident-in-hand";

/** Their look and what they wear. */
export const ADVENTURER_21: Costume = {
	look: {
		hair: "braids",
		hairColor: "chestnut",
		skin: "tan",
		eyes: "blue",
		cloth: "white",
		paint: null,
	},
	pieces: [STRIPES, HEADBAND, FISH_IN_HAND, TRIDENT_IN_HAND],
	colors: {
		x: "#38c0b0",
		X: "#187878",
		q: "#305090",
		d: "#287888",
		D: "#184858",
		n: "#f8e0a0",
		m: "#d0a048",
		M: "#886028",
		i: "#d8f0f8",
		I: "#78a8c8",
	},
	hasTrousers: true,
};

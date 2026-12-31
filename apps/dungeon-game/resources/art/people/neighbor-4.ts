/**
 * How `neighbor-4` is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { STRAPS } from "./pieces/straps";
import { STRAW_HAT } from "./pieces/straw-hat";

/** Their look and what they wear. */
export const NEIGHBOR_4: Costume = {
	look: {
		hair: "cropped",
		hairColor: "brown",
		skin: "tan",
		eyes: "hazel",
		cloth: "red",
		paint: null,
	},
	pieces: [STRAPS, STRAW_HAT],
	colors: {
		d: "#5878a8",
		D: "#38507c",
		k: "#5878a8",
		z: "#f0d078",
		Z: "#b88838",
		x: "#a03830",
		X: "#702028",
	},
	hasTrousers: true,
};

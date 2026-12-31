/**
 * How `adventurer-12` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BREAD_BASKET } from "./pieces/bread-basket";
import { LONG_SKIRT } from "./pieces/long-skirt";
import { STRAW_HAT } from "./pieces/straw-hat";

/** Their look and what they wear. */
export const ADVENTURER_12: Costume = {
	look: {
		hair: "ponytail",
		hairColor: "gray",
		skin: "tan",
		eyes: "black",
		cloth: "pink",
		paint: null,
	},
	pieces: [LONG_SKIRT, STRAW_HAT, BREAD_BASKET],
	colors: {
		z: "#785848",
		Z: "#48302c",
		x: "#d84870",
		X: "#902848",
		i: "#c89048",
		I: "#8c5828",
		j: "#d8b078",
		J: "#a87848",
	},
};

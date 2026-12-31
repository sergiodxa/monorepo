/**
 * How `keeper-shop` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BOTTLES } from "./pieces/bottles";
import { LONG_SKIRT } from "./pieces/long-skirt";
import { POINTED_HAT } from "./pieces/pointed-hat";

/** Their look and what they wear. */
export const KEEPER_SHOP: Costume = {
	look: {
		hair: "ponytail",
		hairColor: "red",
		skin: "pale",
		eyes: "green",
		cloth: "sky",
		paint: null,
	},
	pieces: [LONG_SKIRT, BOTTLES, POINTED_HAT],
	colors: {
		z: "#6850b0",
		Z: "#40307c",
		x: "#f0c028",
		X: "#b08018",
		G: "#ffffff",
		i: "#58d078",
		f: "#e84838",
		j: "#f8d050",
		k: "#784828",
	},
};

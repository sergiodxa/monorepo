/**
 * How Rufo is put together, in the town and in the dungeon: the look and the clothes of a character, and the pieces
 * over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { MOUSTACHE } from "./pieces/moustache";
import { STRAPS } from "./pieces/straps";
import { STRAW_HAT } from "./pieces/straw-hat";

/** Their look and what they wear. */
export const RUFO: Costume = {
	look: {
		hair: "cropped",
		hairColor: "brown",
		skin: "light",
		eyes: "hazel",
		cloth: "red",
		paint: null,
	},
	pieces: [STRAPS, STRAW_HAT, MOUSTACHE],
	colors: { x: "#386048", X: "#203c30" },
	hasTrousers: true,
};

/**
 * How `adventurer-16` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { HAMMER_IN_HAND } from "./pieces/hammer-in-hand";
import { SASH } from "./pieces/sash";

/** Their look and what they wear. */
export const ADVENTURER_16: Costume = {
	look: {
		hair: "cropped",
		hairColor: "black",
		skin: "dark",
		eyes: "brown",
		cloth: "orange",
		paint: null,
	},
	pieces: [SASH, HAMMER_IN_HAND],
	colors: { r: "#48a058", R: "#286838", n: "#d8e0ec", m: "#98a4b8", M: "#5c6880", s: "#905838" },
};

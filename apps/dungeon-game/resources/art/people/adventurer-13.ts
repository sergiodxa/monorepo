/**
 * How `adventurer-13` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { LANTERN_IN_HAND } from "./pieces/lantern-in-hand";
import { SASH } from "./pieces/sash";

/** Their look and what they wear. */
export const ADVENTURER_13: Costume = {
	look: {
		hair: "cropped",
		hairColor: "black",
		skin: "light",
		eyes: "brown",
		cloth: "yellow",
		paint: null,
	},
	pieces: [SASH, LANTERN_IN_HAND],
	colors: { r: "#d85038", R: "#902c28", i: "#fff4b0", I: "#f8c048", m: "#a87838" },
};

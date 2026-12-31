/**
 * How `adventurer-15` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BEARD } from "./pieces/beard";
import { SCARF } from "./pieces/scarf";
import { SHOVEL_IN_HAND } from "./pieces/shovel-in-hand";

/** Their look and what they wear. */
export const ADVENTURER_15: Costume = {
	look: {
		hair: "cropped",
		hairColor: "gray",
		skin: "light",
		eyes: "gray",
		cloth: "brown",
		paint: null,
	},
	pieces: [BEARD, SCARF, SHOVEL_IN_HAND],
	colors: { t: "#587850", T: "#385038", n: "#d8e0ec", m: "#98a4b8", M: "#5c6880" },
};

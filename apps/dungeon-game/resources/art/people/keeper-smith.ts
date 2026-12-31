/**
 * How `keeper-smith` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BEARD } from "./pieces/beard";
import { HAMMER_IN_HAND } from "./pieces/hammer-in-hand";
import { KERCHIEF } from "./pieces/kerchief";
import { LEATHER_APRON } from "./pieces/leather-apron";

/** Their look and what they wear. */
export const KEEPER_SMITH: Costume = {
	look: {
		hair: "cropped",
		hairColor: "black",
		skin: "brown",
		eyes: "hazel",
		cloth: "gray",
		paint: null,
	},
	pieces: [LEATHER_APRON, KERCHIEF, BEARD, HAMMER_IN_HAND],
	colors: {
		c: "#a86c38",
		C: "#6c4020",
		x: "#c84840",
		X: "#802838",
		z: "#f8a088",
		n: "#c0c8d4",
		m: "#808898",
		M: "#505868",
	},
};

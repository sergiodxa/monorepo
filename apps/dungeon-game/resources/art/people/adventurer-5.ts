/**
 * How `adventurer-5` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BEARD } from "./pieces/beard";
import { GREAT_HAMMER_IN_HAND } from "./pieces/great-hammer-in-hand";
import { LEATHER_APRON } from "./pieces/leather-apron";

/** Their look and what they wear. */
export const ADVENTURER_5: Costume = {
	look: {
		hair: "curly",
		hairColor: "brown",
		skin: "dark",
		eyes: "brown",
		cloth: "orange",
		paint: null,
	},
	pieces: [BEARD, LEATHER_APRON, GREAT_HAMMER_IN_HAND],
	colors: { c: "#f0e8d8", C: "#b8a890", n: "#c0c8d4", m: "#808898", M: "#505868", k: "#784828" },
};

/**
 * How `adventurer-1` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BEARD } from "./pieces/beard";
import { SWORD_ON_BACK } from "./pieces/sword-on-back";

/** Their look and what they wear. */
export const ADVENTURER_1: Costume = {
	look: {
		hair: "cropped",
		hairColor: "red",
		skin: "light",
		eyes: "green",
		cloth: "black",
		paint: null,
	},
	outfit: { head: null, body: "steel", feet: "steel" },
	pieces: [SWORD_ON_BACK, BEARD],
};

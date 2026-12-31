/**
 * How `adventurer-3` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { EYEPATCH } from "./pieces/eyepatch";
import { SPEAR_AND_SHIELD } from "./pieces/spear-and-shield";

/** Their look and what they wear. */
export const ADVENTURER_3: Costume = {
	look: {
		hair: "cropped",
		hairColor: "gray",
		skin: "brown",
		eyes: "brown",
		cloth: "scarlet-gold",
		paint: "scarlet-gold",
	},
	outfit: { head: null, body: "iron", feet: "iron" },
	pieces: [EYEPATCH, SPEAR_AND_SHIELD],
};

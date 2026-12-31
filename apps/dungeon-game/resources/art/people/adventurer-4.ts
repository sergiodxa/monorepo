/**
 * How `adventurer-4` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { SPEAR_AND_SHIELD } from "./pieces/spear-and-shield";

/** Their look and what they wear. */
export const ADVENTURER_4: Costume = {
	look: {
		hair: "cropped",
		hairColor: "gray",
		skin: "light",
		eyes: "hazel",
		cloth: "blue-bronze",
		paint: "blue-bronze",
	},
	outfit: { head: "orichalcum", body: "iron", feet: "iron" },
	pieces: [SPEAR_AND_SHIELD],
};

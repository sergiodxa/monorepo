/**
 * How `adventurer-7` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { MOUSTACHE } from "./pieces/moustache";
import { SASH } from "./pieces/sash";

/** Their look and what they wear. */
export const ADVENTURER_7: Costume = {
	look: {
		hair: "cropped",
		hairColor: "black",
		skin: "tan",
		eyes: "black",
		cloth: "white",
		paint: null,
	},
	outfit: { head: null, body: null, feet: "leather", hands: "iron" },
	pieces: [MOUSTACHE, SASH],
};

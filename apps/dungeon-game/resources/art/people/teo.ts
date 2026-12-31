/**
 * How Teo is put together, in the town and in the dungeon: the look and the clothes of a character, and the pieces
 * over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { SASH } from "./pieces/sash";
import { SATCHEL } from "./pieces/satchel";

/** Their look and what they wear. */
export const TEO: Costume = {
	look: {
		hair: "swept",
		hairColor: "copper",
		skin: "tan",
		eyes: "green",
		cloth: "yellow",
		paint: null,
	},
	pieces: [SATCHEL, SASH],
};

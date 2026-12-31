/**
 * How `adventurer-8` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { TWO_AXES } from "./pieces/two-axes";

/** Their look and what they wear. */
export const ADVENTURER_8: Costume = {
	look: {
		hair: "cropped",
		hairColor: "blond",
		skin: "pale",
		eyes: "gray",
		cloth: "blue",
		paint: null,
	},
	outfit: { head: null, body: null, feet: "leather" },
	pieces: [TWO_AXES],
	colors: { n: "#e8f4ff", m: "#98b0c8", M: "#586c88", k: "#784828" },
};

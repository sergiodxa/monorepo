/**
 * How Ilan is put together, in the town and in the dungeon: the look and the clothes of a character, and the pieces
 * over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { CRYSTAL_IN_HAND } from "./pieces/crystal-in-hand";

/** Their look and what they wear. */
export const ILAN: Costume = {
	look: {
		hair: "long",
		hairColor: "blond",
		skin: "dark",
		eyes: "blue",
		cloth: "blue",
		paint: null,
	},
	pieces: [CRYSTAL_IN_HAND],
	colors: { w: "#ffffff", i: "#78e0f8", I: "#3890d8" },
};

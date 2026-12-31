/**
 * How `adventurer-10` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BOOK_IN_ARMS } from "./pieces/book-in-arms";
import { GLASSES } from "./pieces/glasses";
import { LONG_SKIRT } from "./pieces/long-skirt";

/** Their look and what they wear. */
export const ADVENTURER_10: Costume = {
	look: {
		hair: "curly",
		hairColor: "red",
		skin: "dark",
		eyes: "green",
		cloth: "green-silver",
		paint: null,
	},
	pieces: [LONG_SKIRT, GLASSES, BOOK_IN_ARMS],
	colors: { G: "#f8d050", d: "#7848a8", D: "#482870", c: "#d8c8a0" },
};

/**
 * How Cook is put together, in the town and in the dungeon: the look and the clothes of a character, and the pieces
 * over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { APRON } from "./pieces/apron";
import { LONG_SKIRT } from "./pieces/long-skirt";

/** Their look and what they wear. */
export const COOK: Costume = {
	look: {
		hair: "curly",
		hairColor: "blond",
		skin: "light",
		eyes: "blue",
		cloth: "white",
		paint: null,
	},
	pieces: [LONG_SKIRT, APRON],
	colors: { c: "#e8a860", C: "#a86c38" },
};

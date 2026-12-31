/**
 * How `neighbor-2` is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { APRON } from "./pieces/apron";
import { CAP } from "./pieces/cap";
import { LONG_SKIRT } from "./pieces/long-skirt";

/** Their look and what they wear. */
export const NEIGHBOR_2: Costume = {
	look: {
		hair: "curly",
		hairColor: "black",
		skin: "dark",
		eyes: "brown",
		cloth: "orange",
		paint: null,
	},
	pieces: [LONG_SKIRT, APRON, CAP],
	colors: { c: "#ffffff", C: "#c8cce0" },
};

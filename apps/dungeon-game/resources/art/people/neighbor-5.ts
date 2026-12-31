/**
 * How `neighbor-5` is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BUN } from "./pieces/bun";
import { GLASSES } from "./pieces/glasses";
import { LONG_SKIRT } from "./pieces/long-skirt";

/** Their look and what they wear. */
export const NEIGHBOR_5: Costume = {
	look: {
		hair: "tousled",
		hairColor: "gray",
		skin: "light",
		eyes: "gray",
		cloth: "purple",
		paint: null,
	},
	pieces: [LONG_SKIRT, BUN, GLASSES],
	colors: { G: "#d8a030", r: "#8060b8", R: "#503878" },
};

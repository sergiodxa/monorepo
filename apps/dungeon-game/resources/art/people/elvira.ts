/**
 * How Elvira is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { GLASSES } from "./pieces/glasses";
import { LONG_SKIRT } from "./pieces/long-skirt";

/** Their look and what they wear. */
export const ELVIRA: Costume = {
	look: {
		hair: "bun",
		hairColor: "gray",
		skin: "brown",
		eyes: "brown",
		cloth: "green",
		paint: null,
	},
	pieces: [LONG_SKIRT, GLASSES],
};

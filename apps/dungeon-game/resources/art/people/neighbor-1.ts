/**
 * How `neighbor-1` is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BEARD } from "./pieces/beard";
import { WALKING_STICK } from "./pieces/walking-stick";

/** Their look and what they wear. */
export const NEIGHBOR_1: Costume = {
	look: {
		hair: "cropped",
		hairColor: "gray",
		skin: "pale",
		eyes: "blue",
		cloth: "brown",
		paint: null,
	},
	pieces: [BEARD, WALKING_STICK],
	colors: { l: "#ffffff", h: "#e8e8f0", H: "#a8acbc", L: "#fff4ea" },
	isBald: true,
};

/**
 * How `adventurer-18` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BEARD } from "./pieces/beard";
import { MALLET_IN_HAND } from "./pieces/mallet-in-hand";
import { MILESTONE_ON_BACK } from "./pieces/milestone-on-back";

/** Their look and what they wear. */
export const ADVENTURER_18: Costume = {
	look: {
		hair: "long",
		hairColor: "copper",
		skin: "pale",
		eyes: "blue",
		cloth: "blue",
		paint: null,
	},
	pieces: [BEARD, MILESTONE_ON_BACK, MALLET_IN_HAND],
	colors: { n: "#d0d4dc", m: "#a0a8b4", M: "#687080", v: "#3888c8", z: "#c89058", Z: "#885830" },
};

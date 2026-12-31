/**
 * How `adventurer-14` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BOTTLES } from "./pieces/bottles";
import { LONG_SKIRT } from "./pieces/long-skirt";
import { RAVEN } from "./pieces/raven";

/** Their look and what they wear. */
export const ADVENTURER_14: Costume = {
	look: {
		hair: "ponytail",
		hairColor: "red",
		skin: "pale",
		eyes: "green",
		cloth: "black",
		paint: null,
	},
	pieces: [LONG_SKIRT, BOTTLES, RAVEN],
	colors: { i: "#78d070", f: "#b878d8", j: "#d85868", v: "#38344c", V: "#201c30", y: "#d8a848" },
};

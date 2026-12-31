/**
 * How `neighbor-6` is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BREAD_BASKET } from "./pieces/bread-basket";
import { FLOWER } from "./pieces/flower";
import { LONG_SKIRT } from "./pieces/long-skirt";

/** Their look and what they wear. */
export const NEIGHBOR_6: Costume = {
	look: {
		hair: "curly",
		hairColor: "black",
		skin: "brown",
		eyes: "black",
		cloth: "pink",
		paint: null,
	},
	pieces: [LONG_SKIRT, FLOWER, BREAD_BASKET],
	colors: { f: "#ffffff", i: "#c89048", I: "#8c5828", j: "#f0c070", J: "#c07830" },
};

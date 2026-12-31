/**
 * How Cobbler is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { GLASSES } from "./pieces/glasses";
import { LEATHER_APRON } from "./pieces/leather-apron";

/** Their look and what they wear. */
export const COBBLER: Costume = {
	look: {
		hair: "cropped",
		hairColor: "brown",
		skin: "tan",
		eyes: "hazel",
		cloth: "green",
		paint: null,
	},
	pieces: [LEATHER_APRON, GLASSES],
	colors: { c: "#a86c38", C: "#6c4020", G: "#d8a030", L: "#f8d8a8" },
	isBald: true,
};

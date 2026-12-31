/**
 * How Ema is put together, in the town and in the dungeon: the look and the clothes of a character, and the pieces
 * over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { SCARF } from "./pieces/scarf";

/** Their look and what they wear. */
export const EMA: Costume = {
	look: {
		hair: "ponytail",
		hairColor: "brown",
		skin: "brown",
		eyes: "hazel",
		cloth: "gray",
		paint: null,
	},
	outfit: { head: null, body: "leather", feet: "leather" },
	pieces: [SCARF],
	colors: { t: "#d84840", T: "#902838" },
};

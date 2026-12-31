/**
 * How `neighbor-7` is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { BUN } from "./pieces/bun";
import { LEATHER_APRON } from "./pieces/leather-apron";
import { MEASURING_TAPE } from "./pieces/measuring-tape";

/** Their look and what they wear. */
export const NEIGHBOR_7: Costume = {
	look: {
		hair: "tousled",
		hairColor: "black",
		skin: "tan",
		eyes: "hazel",
		cloth: "purple",
		paint: null,
	},
	pieces: [LEATHER_APRON, BUN, MEASURING_TAPE],
	colors: {
		c: "#5c6c94",
		C: "#384468",
		r: "#e84838",
		R: "#982838",
		t: "#f8d050",
		T: "#a87020",
	},
};

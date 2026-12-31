/**
 * How `adventurer-9` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { SPIKES } from "./pieces/spikes";
import { STRAPS } from "./pieces/straps";

/** Their look and what they wear. */
export const ADVENTURER_9: Costume = {
	look: {
		hair: "tousled",
		hairColor: "black",
		skin: "brown",
		eyes: "brown",
		cloth: "purple",
		paint: null,
	},
	pieces: [SPIKES, STRAPS],
	colors: { d: "#f8d050", D: "#a87020" },
};

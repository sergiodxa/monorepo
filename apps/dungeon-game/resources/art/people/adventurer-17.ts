/**
 * How `adventurer-17` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { CROOK_ON_SHOULDER } from "./pieces/crook-on-shoulder";
import { LAMB_IN_ARMS } from "./pieces/lamb-in-arms";
import { SCARF } from "./pieces/scarf";

/** Their look and what they wear. */
export const ADVENTURER_17: Costume = {
	look: {
		hair: "curly",
		hairColor: "gray",
		skin: "light",
		eyes: "green",
		cloth: "brown",
		paint: null,
	},
	pieces: [SCARF, CROOK_ON_SHOULDER, LAMB_IN_ARMS],
	colors: { t: "#a8b848", T: "#6c7c30", c: "#f8f4e8", C: "#c8c0b0", v: "#4c4048" },
};

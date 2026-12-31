/**
 * How `adventurer-19` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { CAPE } from "./pieces/cape";
import { MASK_IN_HAND } from "./pieces/mask-in-hand";
import { RUFF } from "./pieces/ruff";

/** Their look and what they wear. */
export const ADVENTURER_19: Costume = {
	look: {
		hair: "swept",
		hairColor: "black",
		skin: "tan",
		eyes: "green",
		cloth: "purple",
		paint: null,
	},
	pieces: [CAPE, RUFF, MASK_IN_HAND],
	colors: { t: "#288858", T: "#185840", w: "#ffffff", f: "#c0c8dc", i: "#f8d060", I: "#c08828" },
};

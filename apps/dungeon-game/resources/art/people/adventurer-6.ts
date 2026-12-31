/**
 * How `adventurer-6` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { SATCHEL } from "./pieces/satchel";
import { SCARF } from "./pieces/scarf";

/** Their look and what they wear. */
export const ADVENTURER_6: Costume = {
	look: {
		hair: "tousled",
		hairColor: "blond",
		skin: "tan",
		eyes: "blue",
		cloth: "yellow",
		paint: null,
	},
	pieces: [SCARF, SATCHEL],
	colors: {
		t: "#58b8e8",
		T: "#2870a8",
		c: "#b87840",
		C: "#784828",
		k: "#784828",
		d: "#405080",
		D: "#283058",
	},
	hasTrousers: true,
};

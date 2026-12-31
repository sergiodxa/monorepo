/**
 * How Carrier is put together, in the town and in the dungeon: the look and the clothes of a character, and the
 * pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { CAP } from "./pieces/cap";
import { STRAPS } from "./pieces/straps";

/** Their look and what they wear. */
export const CARRIER: Costume = {
	look: {
		hair: "cropped",
		hairColor: "blond",
		skin: "tan",
		eyes: "brown",
		cloth: "brown",
		paint: null,
	},
	pieces: [STRAPS, CAP],
	colors: {
		d: "#506048",
		D: "#344030",
		k: "#784828",
		c: "#3c7058",
		C: "#28503c",
	},
	hasTrousers: true,
};

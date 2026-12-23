/**
 * The colors of the walls and the floor of each trade: dark wood and blue plaster for the Guild, warm
 * stone for the smith, and light boards with green plaster for the shop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Trade } from "./interior-tiles";
import type { Palette } from "./sprite";

import { DUNGEON_PALETTES, HOME_PALETTE } from "./tiles";

/** The colors of each trade's room. */
export const INTERIOR_PALETTES: Readonly<Record<Trade, Palette>> = {
	guild: {
		...HOME_PALETTE,
		a: "#8f5f42",
		b: "#a87350",
		c: "#7c5038",
		d: "#56362a",
		e: "#85573c",
		f: "#b98460",
		A: "#d3dcec",
		B: "#c2cde2",
		C: "#aebcd6",
		D: "#8c9cbc",
		E: "#66749a",
		H: "#94a2c0",
		I: "#66749a",
		J: "#505c80",
		G: "#a2b0cc",
		T: "#a8704a",
		U: "#7a4c34",
		V: "#54342a",
	},
	smith: {
		...DUNGEON_PALETTES[0],
		a: "#77696a",
		b: "#8c7d7a",
		c: "#695c5f",
		d: "#4a4046",
		e: "#706264",
		f: "#a09089",
		A: "#c9b7ac",
		B: "#ac9a94",
		C: "#91807f",
		D: "#6d5f65",
		E: "#483e48",
		G: "#9d8c89",
		H: "#7a6b6e",
		I: "#5d5058",
		J: "#41373f",
		T: "#e2d2c4",
		U: "#b7a49c",
		V: "#7c6d70",
		X: "#120e1c",
		Y: "#1a1526",
		Z: "#0d0a15",
	},
	shop: {
		...HOME_PALETTE,
		a: "#c39263",
		b: "#d9ab78",
		c: "#ad7d52",
		d: "#825a3c",
		e: "#b98859",
		f: "#e6bd8a",
		A: "#e6ecc8",
		B: "#d7e0b6",
		C: "#c6d2a2",
		D: "#a4b484",
		E: "#7c8e66",
		H: "#a8b688",
		I: "#7c8c64",
		J: "#64744f",
		G: "#b6c496",
	},
};

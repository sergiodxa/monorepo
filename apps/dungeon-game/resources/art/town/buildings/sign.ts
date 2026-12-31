/**
 * The signs of the trades, on a board that hangs over the street.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The emblem of each trade, drawn on its hanging sign. */
const EMBLEMS = {
	smith: [
		"............",
		"00000000000.",
		"0666666666o0",
		".0777777770.",
		"..00077000..",
		"....0770....",
		"....0770....",
		"..00777700..",
		"..07777770..",
		"..00000000..",
	],
	shop: [
		"....0000....",
		"....0ww0....",
		"....0NN0....",
		"...0N..N0...",
		"..0N3333N0..",
		".0N233333N0.",
		".0N223333N0.",
		".0N333333N0.",
		"..0N3333N0..",
		"...000000...",
	],
	home: [
		"............",
		".000....000.",
		"0QQ30..03330",
		"0Q3333333330",
		"0333333333.0",
		".03333333 0.",
		"..0333330...",
		"...03330....",
		"....030.....",
		".....0......",
	],
} as const;

/** A board hanging from an iron arm. */
export function drawSign(trade: keyof typeof EMBLEMS): string[] {
	let sketch = new Sketch();
	sketch.fill(3, 2, 26, 3, "0").fill(4, 3, 24, 1, "7").fill(8, 5, 1, 4, "0").fill(23, 5, 1, 4, "0");
	sketch
		.fill(5, 8, 22, 19, "0")
		.fill(6, 9, 20, 17, "E")
		.fill(7, 10, 18, 15, "B")
		.fill(7, 10, 18, 1, "A");
	return sketch
		.stamp(
			EMBLEMS[trade].map((row) => row.replaceAll(" ", "0")),
			10,
			12,
		)
		.tile();
}

/** The sign of each trade. */
export const SIGNS: Family = familyOf(
	{ smith: drawSign("smith"), shop: drawSign("shop"), home: drawSign("home") },
	TOWN_PALETTE,
);

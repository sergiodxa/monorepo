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

import { ANVIL } from "./sign/anvil";
import { BOTTLE } from "./sign/bottle";
import { HEART } from "./sign/heart";

/** The emblem of each trade, drawn on its hanging sign. */
const EMBLEMS = {
	smith: ANVIL,
	shop: BOTTLE,
	home: HEART,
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
	return sketch.stamp(EMBLEMS[trade], 10, 12).tile();
}

/** The sign of each trade. */
export const SIGNS: Family = familyOf(
	{ smith: drawSign("smith"), shop: drawSign("shop"), home: drawSign("home") },
	TOWN_PALETTE,
);

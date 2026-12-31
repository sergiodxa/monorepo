/**
 * The candles that burn before the statue of a home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { drawn, familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import { wax } from "./candle";

/** The candles on the step of a statue, by their left side, their foot and their height, in pixels. */
export const OFFERINGS: ReadonlyArray<readonly [x: number, foot: number, height: number]> = [
	[14, 51, 21],
	[8, 58, 14],
	[111, 51, 21],
	[117, 58, 14],
];

/** A candle that burns before the statue of a home, at one side of its two tiles. */
function drawOffering(x: number): Sketch {
	return wax(new Sketch(), x, 29, 11);
}

/** The candles that wait on both sides of a statue for whoever comes to it. */
function drawOfferings(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 4);
	for (let [x, foot, height] of OFFERINGS) wax(sketch, x, foot, height);
	return sketch;
}

/** The candle at each side of the statue. */
export const OFFERING_CANDLES: Family = familyOf(
	{ w: drawOffering(5).tile(), e: drawOffering(24).tile() },
	TOWN_PALETTE,
);

/** The candles that wait for whoever comes. */
export const VIGIL: Bitmap = drawn(drawOfferings(), TOWN_PALETTE);

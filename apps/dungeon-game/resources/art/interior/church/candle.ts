/**
 * Candles of wax, and the flame that moves over them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import { LEFT_FLAME } from "./candle/left-flame";
import { RIGHT_FLAME } from "./candle/right-flame";
import { STRAIGHT_FLAME } from "./candle/straight-flame";

/** A candle of wax by its foot. */
export function wax(sketch: Sketch, x: number, foot: number, height: number): Sketch {
	return sketch
		.fill(x - 1, foot - height - 1, 5, height + 2, "0")
		.fill(x, foot - height, 3, height, "A")
		.fill(x, foot - height, 1, height, "g")
		.fill(x + 2, foot - height + 2, 1, height - 2, "C");
}

/** How many moments the flame of a candle has. */
export const CANDLE_FRAMES = 3;

/** The flame of a candle, by its foot in the middle of the lower side of a small grid. */
function drawCandleFlame(frame: number): Grid {
	let flames = [STRAIGHT_FLAME, LEFT_FLAME, RIGHT_FLAME];
	return new Sketch().stamp(flames[frame]!, 0, 0).tile();
}

/** The flame of a candle, by its moment. */
export const CANDLE_FLAMES: Family = familyOf(
	Object.fromEntries(
		Array.from({ length: CANDLE_FRAMES }, (_, frame) => [frame, drawCandleFlame(frame)]),
	),
	TOWN_PALETTE,
);

/**
 * The crystals that grow in the cracks of the terrace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A crystal in a crack of the terrace. */
function drawSprout(variant: number): string[] {
	let small: Grid = ["...0..", "..0g0.", "..0!0.", ".0g!?0", ".0!?0.", "00!?00", ".0000."];
	let [x, y] = [
		[5, 6],
		[18, 14],
		[11, 20],
	][variant]!;
	let sketch = new Sketch().each((across, down) => {
		let crack = down - y! - 5 - Math.round(Math.sin(across / 3) * 1.5);
		return crack === 0 && Math.abs(across - x! - 3) < 13 ? "?" : null;
	});
	return sketch
		.stamp(small, x!, y!)
		.stamp(["0.", "!0", "?0"], x! + 7, y! + 4)
		.tile();
}

/** The crystals, by their variant. */
export const SPROUTS: Family = familyOf(
	{ "0": drawSprout(0), "1": drawSprout(1), "2": drawSprout(2) },
	TOWN_PALETTE,
);

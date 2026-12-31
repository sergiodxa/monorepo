/**
 * The bush that fills the corners of the town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

import type { Clump } from "./leaves";

import { leafAt } from "./leaves";

/** A round bush. */
function drawBush(): string[] {
	let clumps: Clump[] = [
		[10, 19, 8],
		[22, 19, 8],
		[16, 14, 9],
	];
	let sketch = new Sketch().each((x, y) => leafAt(x, y, clumps, 97));
	return ground(outline(sketch), 16, 27, 14, 4).tile();
}

/** The bush, one tile. */
export const BUSH: Bitmap = drawn(drawBush(), TOWN_PALETTE);

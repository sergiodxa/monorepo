/**
 * The shade of a building on its right, away from the light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The shade a building leaves on the ground beside it. */
export function drawShade(): string[] {
	return new Sketch().each((x, y) => (x < 9 - (y >> 4) ? "_" : null)).tile();
}

/** The shade, one tile that repeats along the side. */
export const SHADE: Bitmap = drawn(drawShade(), TOWN_PALETTE);

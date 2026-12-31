/**
 * The turned earth of the gardens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** Turned earth, in two ridges for each tile. */
function soilAt(x: number, y: number): string {
	let line = (y + Math.round(Math.sin((x / TILE) * Math.PI * 4) * 0.8) + TILE) % 16;
	if (grain(x, y, 161) > 0.95) return "i";
	return band(
		line,
		[
			[2, "h"],
			[8, "i"],
			[11, "G"],
			[14, "H"],
		],
		"G",
	);
}

/** The earth, one tile that repeats. */
export const SOIL: Bitmap = drawn(new Sketch().each(soilAt), TOWN_PALETTE);

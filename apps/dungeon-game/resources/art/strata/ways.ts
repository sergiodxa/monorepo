/**
 * The stairs and the passage between floors in the stone of each stratum: the same steps as the caves,
 * whose light tells which way they go, with the colors of the walls around them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../sprite";

import { flatOf } from "../bitmap";
import { PASSAGE } from "../item";
import { STAIRS_DOWN, STAIRS_UP } from "../stairs";

import { dye } from "./kit";

/** The ways between floors, as bitmaps at full detail. */
export interface Ways {
	/** 78 by 78 pixels at most, like the ones of the caves. */
	stairsUp: Bitmap;
	stairsDown: Bitmap;
	passage: Bitmap;
}

/** Gives the stairs and the passage the colors of a stratum's walls, from the dark to their light. */
export function drawWays(palette: Palette): Ways {
	let ramp = ["0", "Z", "E", "D", "C", "B", "A", "T"].map((key) => palette[key]!);
	let paint = (way: Bitmap): Bitmap => way.recolor(dye(way.colors, ramp));
	return {
		stairsUp: paint(STAIRS_UP),
		stairsDown: paint(STAIRS_DOWN),
		passage: paint(flatOf(PASSAGE)),
	};
}

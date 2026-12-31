/**
 * The flower that found its way between two slabs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { FLOOR_COLORS } from "../colors";

/** The flower that found its way between two slabs. */
export const DAISY: Bitmap = drawn(
	[
		"...mm...",
		".mmMmmm.",
		".mMyyMm.",
		"mmyyYymm",
		".mMyYMm.",
		".mmmMmm.",
		"...gm...",
		"...g..g.",
		".g.gGgg.",
		".gggGg..",
		"..ggG...",
		"...gG...",
	],
	FLOOR_COLORS,
);

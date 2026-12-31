/**
 * The largest of the leaves the wind brought in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { FLOOR_COLORS } from "../colors";

/** The largest of the leaves the wind brought in. */
export const LARGE_LEAF: Bitmap = drawn(
	[
		"....g..",
		"...gg..",
		"..gggG.",
		".gggGG.",
		".gggGGG",
		".ggGGG.",
		"..GGG..",
		".G.....",
		"G......",
	],
	FLOOR_COLORS,
);

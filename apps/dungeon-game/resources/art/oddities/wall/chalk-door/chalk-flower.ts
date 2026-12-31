/**
 * A flower in a pot, in chalk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { WALL_COLORS } from "../colors";

/** A flower in a pot, in chalk. */
export const CHALK_FLOWER: Bitmap = drawn(
	[
		"...cc...",
		".cc..cc.",
		".c.cc.c.",
		".cc..cc.",
		"...cc...",
		"...c....",
		"...c.cc.",
		"...cc...",
		".cc.c...",
		"...c....",
		"cccccccc",
		"cc....cc",
		".c....c.",
		".c....c.",
		".c....c.",
		".cccccc.",
	],
	WALL_COLORS,
);

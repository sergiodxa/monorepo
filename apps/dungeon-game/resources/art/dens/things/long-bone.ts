/**
 * A long bone in the den of Nidhogg.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { BONE_COLORS } from "./colors";

/** A long bone in the den of Nidhogg. */
export const LONG_BONE: Bitmap = drawn(
	[
		".00.........00..",
		"0aa0.......0aa0.",
		"0aaa0000000aaab0",
		".0aaaaaaaaaaabb0",
		"0abb0000000abb0.",
		"0bb0.......0bb0.",
		".00.........00..",
	],
	BONE_COLORS,
);

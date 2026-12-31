/**
 * A cup of gold, from the treasure of Fafnir.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { TREASURE_COLORS } from "./colors";

/** A cup of gold, from the treasure of Fafnir. */
export const CUP: Bitmap = drawn(
	[
		".00000000.",
		"0aabbbbcc0",
		"0abbbbbcc0",
		".0abbbbc0.",
		"..0abbc0..",
		"...0bc0...",
		"...0bc0...",
		"..0abcc0..",
		".00000000.",
	],
	TREASURE_COLORS,
);

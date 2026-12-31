/**
 * An apple of gold, from the tree Ladon keeps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { APPLE_COLORS } from "./colors";

/** An apple of gold, from the tree Ladon keeps. */
export const APPLE: Bitmap = drawn(
	[
		".....00.....",
		"....0s0gg...",
		"..000s0gg0..",
		".0aab0bbb0..",
		"0aaabbbbbc0.",
		"0ahabbbbcc0.",
		"0aabbbbbcc0.",
		"0abbbbbccc0.",
		".0bbbbccc0..",
		"..0bccc00...",
		"...0000.....",
	],
	APPLE_COLORS,
);

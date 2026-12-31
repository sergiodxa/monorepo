/**
 * A skull in the den of Nidhogg.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { BONE_COLORS } from "./colors";

/** A skull in the den of Nidhogg. */
export const SKULL: Bitmap = drawn(
	[
		"...000000...",
		"..0aaaaab0..",
		".0aaaaaabb0.",
		".0a00aa00b0.",
		".0a00aa00b0.",
		".0aaa00abb0.",
		"..0aaaabb0..",
		"...0a0a00...",
		"...000000...",
	],
	BONE_COLORS,
);

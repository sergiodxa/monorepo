/**
 * A skull in its niche.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { DUNGEON_PALETTES } from "../palettes";

/** A skull in its niche. */
export const SKULL: Bitmap = drawn(
	[
		"....00000....",
		"..00TTTAA00..",
		".0TTTTAAAAB0.",
		"0TTTAAAAAABB0",
		"0TAAAAAAAABB0",
		"0A000AA000BB0",
		"0A000AA000BC0",
		"0AA0AAAA0BBC0",
		".0AAA00ABBC0.",
		"..0AAAABBC0..",
		"..0A0A0B0C0..",
		"..0A0A0B0C0..",
		"...0000000...",
	],
	DUNGEON_PALETTES[0]!,
);

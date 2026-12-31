/**
 * A skull that looks out of the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A skull that looks out of the wall. */
export const SKULL: Bitmap = drawn(
	[
		"..000000..",
		".0AAAAAB0.",
		"0AAAAAABB0",
		"0AAAABBBC0",
		"0A00BB00C0",
		"0A00BB00C0",
		"0AABB0BCC0",
		".0ABBBBC0.",
		"..0A0B0C0.",
		"..000000..",
	],
	PALETTE,
);

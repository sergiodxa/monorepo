/**
 * A pick left against the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A pick left against the wall. */
export const PICK: Bitmap = drawn(
	[
		".000.....",
		"0ABB00...",
		".00CDD0..",
		"...0UD0..",
		"...0U0D0.",
		"..0U0.0D0",
		"..0U0..00",
		".0U0.....",
		".0U0.....",
		"0U0......",
		"000......",
	],
	PALETTE,
);

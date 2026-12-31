/**
 * Loose straw.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** Loose straw. */
export const STRAW: Bitmap = drawn(
	["y......", ".yyy...", "....yyT", "..yy...", "yy....."],
	PALETTE,
);

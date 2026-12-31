/**
 * The rune in the rock that points up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The rune in the rock that points up. */
export const ARROW_RUNE: Bitmap = drawn(
	["..11..", ".1111.", "111111", "111111", "1.11.1", "..11..", "..11..", "..11..", "..11.."],
	PALETTE,
);

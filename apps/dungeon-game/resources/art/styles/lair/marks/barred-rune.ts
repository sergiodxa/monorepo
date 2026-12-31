/**
 * The rune in the rock with two bars.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The rune in the rock with two bars. */
export const BARRED_RUNE: Bitmap = drawn(
	["11..11", "111.11", "111111", "11.111", "11..11", "11..11", "111.11", "111111", "11.111"],
	PALETTE,
);

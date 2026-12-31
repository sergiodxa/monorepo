/**
 * The steam of a bowl, which says somebody was here a moment ago.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { STANDING_COLORS } from "../colors";

/** The steam of a bowl, which says somebody was here a moment ago. */
export const STEAM: Bitmap = drawn(
	["..V..V", ".V..V.", ".v..v.", "..v..v", "..v..v", ".v..v."],
	STANDING_COLORS,
);

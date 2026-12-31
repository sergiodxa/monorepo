/**
 * The sign of Odin on the base of the statue: a knot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Odin on the base of the statue: a knot. */
export const SIGN: Bitmap = drawn(
	["..y....y..", "...y..y...", "....yy....", "...y..y...", "..yy..yy..", "..y.yy.y.."],
	STATUE_COLORS,
);

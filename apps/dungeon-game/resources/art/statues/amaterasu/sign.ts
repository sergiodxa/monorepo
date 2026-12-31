/**
 * The sign of Amaterasu on the base of the statue: the sun as it rises.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Amaterasu on the base of the statue: the sun as it rises. */
export const SIGN: Bitmap = drawn(
	["y..y..y..y", ".y......y.", "...yyyy...", "yy.yzzy.yy", "..yzzzzy..", "yyyyyyyyyy"],
	STATUE_COLORS,
);

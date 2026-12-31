/**
 * The sign of the guardian on the base of the statue: a light between two wings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of the guardian on the base of the statue: a light between two wings. */
export const SIGN: Bitmap = drawn(
	["....yy....", "y..yzzy..y", "yy.yzzy.yy", ".yy.yy.yy.", "..yy..yy..", "...yyyy..."],
	STATUE_COLORS,
);

/**
 * The sign of Skadi on the base of the statue: a snowflake.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Skadi on the base of the statue: a snowflake. */
export const SIGN: Bitmap = drawn(
	["y..yyyy..y", ".yy.yy.yy.", "yyyyzzyyyy", "yyyyzzyyyy", ".yy.yy.yy.", "y..yyyy..y"],
	STATUE_COLORS,
);

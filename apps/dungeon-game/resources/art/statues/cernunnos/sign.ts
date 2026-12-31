/**
 * The sign of Cernunnos on the base of the statue: a pair of antlers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Cernunnos on the base of the statue: a pair of antlers. */
export const SIGN: Bitmap = drawn(
	["y..y..y..y", "yy.y..y.yy", ".yyy..yyy.", "...yyyy...", "....yy....", "....yy...."],
	STATUE_COLORS,
);

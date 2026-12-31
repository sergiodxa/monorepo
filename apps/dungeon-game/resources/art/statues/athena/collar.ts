/**
 * The collar of Athena, of scales.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The collar of Athena, of scales. */
export const COLLAR: Bitmap = drawn(
	["yDyDyDyDyDy", ".yDyDyDyDy.", "..yDyzyDy..", "....yyy...."],
	STATUE_COLORS,
);

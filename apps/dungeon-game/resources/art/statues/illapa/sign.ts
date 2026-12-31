/**
 * The sign of Illapa on the base of the statue: a bolt of lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Illapa on the base of the statue: a bolt of lightning. */
export const SIGN: Bitmap = drawn(
	[".....yyy..", "....yyy...", "...yyyyy..", "....zzy...", "...yy.....", "..yy......"],
	STATUE_COLORS,
);

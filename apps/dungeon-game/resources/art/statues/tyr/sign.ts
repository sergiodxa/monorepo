/**
 * The sign of Tyr on the base of the statue: his rune.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Tyr on the base of the statue: his rune. */
export const SIGN: Bitmap = drawn(
	["....yy....", "..yyyyyy..", ".yy.yy.yy.", "....yy....", "....yy....", "....yy...."],
	STATUE_COLORS,
);

/**
 * The sign of Neith on the base of the statue: two arrows that cross.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Neith on the base of the statue: two arrows that cross. */
export const SIGN: Bitmap = drawn(
	["y........y", ".yy....yy.", "...yyyy...", "...yyyy...", ".yy....yy.", "y........y"],
	STATUE_COLORS,
);

/**
 * The sign of Hades on the base of the statue: his bident.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Hades on the base of the statue: his bident. */
export const SIGN: Bitmap = drawn(
	["yy......yy", ".yy....yy.", ".yyyyyyyy.", "...yyyy...", "....yy....", "....yy...."],
	STATUE_COLORS,
);

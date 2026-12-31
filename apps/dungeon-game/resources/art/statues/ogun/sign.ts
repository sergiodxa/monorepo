/**
 * The sign of Ogun on the base of the statue: an anvil.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Ogun on the base of the statue: an anvil. */
export const SIGN: Bitmap = drawn(
	["yyyyyyyyy.", ".yzzzzyyyy", "...yyyy...", "...yyyy...", "..yyyyyy..", ".yyyyyyyy."],
	STATUE_COLORS,
);

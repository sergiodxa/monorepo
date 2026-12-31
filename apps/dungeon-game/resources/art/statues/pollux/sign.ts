/**
 * The sign of Pollux on the base of the statue: a fist.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Pollux on the base of the statue: a fist. */
export const SIGN: Bitmap = drawn(
	["..yyyyyy..", ".yoyoyoyy.", "yyyyyyyyyy", "yyyyyyyyy.", ".yyyyyyyy.", "..yyyyyy.."],
	STATUE_COLORS,
);

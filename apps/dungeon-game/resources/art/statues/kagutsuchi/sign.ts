/**
 * The sign of Kagutsuchi on the base of the statue: a flame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Kagutsuchi on the base of the statue: a flame. */
export const SIGN: Bitmap = drawn(
	["....y.....", "...yy.y...", "..yyyyy...", ".yyyzyyy..", ".yyzzzyy..", "..yyyyy..."],
	STATUE_COLORS,
);

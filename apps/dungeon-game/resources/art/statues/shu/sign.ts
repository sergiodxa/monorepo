/**
 * The sign of Shu on the base of the statue: a feather.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Shu on the base of the statue: a feather. */
export const SIGN: Bitmap = drawn(
	[".....yyyy.", "...yyzzyy.", "..yzzYzy..", ".yzYzzy...", ".yYyyy....", "yy........"],
	STATUE_COLORS,
);

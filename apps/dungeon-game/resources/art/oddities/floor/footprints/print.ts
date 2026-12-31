/**
 * The print of a boot full of dust that walks to the right: its sole and its heel, with the shade under them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { FLOOR_COLORS } from "../colors";

/** The print of a boot full of dust that walks to the right: its sole and its heel, with the shade under them. */
export const PRINT: Bitmap = drawn(
	[".ff.ffff.", "fff.fffff", "fff.fffff", ".FF.FFFF.", ".__.____."],
	FLOOR_COLORS,
);

/**
 * The sign of Hecate on the base of the statue: a road that parts in two.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Hecate on the base of the statue: a road that parts in two. */
export const SIGN: Bitmap = drawn(
	["yy......yy", ".yy....yy.", "..yyyyyy..", "....yy....", "....yy....", "....yy...."],
	STATUE_COLORS,
);

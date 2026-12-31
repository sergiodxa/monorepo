/**
 * The face of Neith.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The face of Neith. */
export const FACE: Bitmap = drawn(
	["bccbbbaa", "coobboaa", "bbbcbaaa", ".bbDDaA.", "..baaA.."],
	STATUE_COLORS,
);

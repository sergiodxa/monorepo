/**
 * A face seen from the front, with its hair or helmet left to whoever carves it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../tileset";

import { STATUE_COLORS } from "./colors";

/** A face seen from the front, with its hair or helmet left to whoever carves it. */
export const FACE: Bitmap = drawn(
	["bccbbbaa", "coobbooa", "bbbcbbaa", ".bbDDaA.", "..baaA.."],
	STATUE_COLORS,
);

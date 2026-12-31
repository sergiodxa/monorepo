/**
 * The blade of Morrigan, with its hilt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The blade of Morrigan, with its hilt. */
export const BLADE: Bitmap = drawn(
	["oooooo", "oyzyYo", "oocbAo", ".ocbAo", ".ocbAo", ".ocbAo", ".ocbo.", "..oco.", "..oo.."],
	STATUE_COLORS,
);

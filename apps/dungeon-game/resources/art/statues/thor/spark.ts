/**
 * The lightning over the hammer of Thor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The lightning over the hammer of Thor. */
export const SPARK: Bitmap = drawn(
	["...LL", "..Ll.", ".Lll.", "..LlL", ".Ll..", ".L..."],
	STATUE_COLORS,
);

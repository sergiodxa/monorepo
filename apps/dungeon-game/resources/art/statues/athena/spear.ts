/**
 * The point of the spear of Athena.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The point of the spear of Athena. */
export const SPEAR: Bitmap = drawn(
	["..o..", ".oyo.", "ozyYo", "ozyYo", "ozyYo", ".oyo."],
	STATUE_COLORS,
);

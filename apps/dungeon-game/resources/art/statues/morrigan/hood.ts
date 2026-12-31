/**
 * The hood of Morrigan.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The hood of Morrigan. */
export const HOOD: Bitmap = drawn(
	["...oooooo...", "..oDDDDDDo..", ".oDDooooDDo.", ".oDooyyooDo.", ".oDobbbaoDo."],
	STATUE_COLORS,
);

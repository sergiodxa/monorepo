/**
 * The point of the spear of Odin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The point of the spear of Odin. */
export const SPEAR: Bitmap = drawn(
	["...o...", "..ozo..", ".ozyYo.", ".ozyYo.", "ozyyYYo", ".ozyYo.", ".ooyoo.", "..oyo.."],
	STATUE_COLORS,
);

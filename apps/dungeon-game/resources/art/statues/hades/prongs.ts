/**
 * The two prongs of the bident of Hades.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The two prongs of the bident of Hades. */
export const PRONGS: Bitmap = drawn(
	["oo.....oo", "ozo...oyo", "oyo...oyo", "oyo...oyo", "ozyo.oyYo", ".oyyyyYo.", "..ooooo.."],
	STATUE_COLORS,
);

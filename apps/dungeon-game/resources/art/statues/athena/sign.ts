/**
 * The sign of Athena on the base of the statue: an owl with its wings open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Athena on the base of the statue: an owl with its wings open. */
export const SIGN: Bitmap = drawn(
	["yy......yy", "yyyy..yyyy", "yo.yyyy.oy", "yyyyzzyyyy", ".yyyyyyyy.", "...yyyy..."],
	STATUE_COLORS,
);

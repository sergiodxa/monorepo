/**
 * The star over the head of Pollux.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The star over the head of Pollux. */
export const STAR: Bitmap = drawn(
	["...oo...", "...zz...", "oozzzzoo", ".ozzzyo.", "..yzzy..", ".oy..yo."],
	STATUE_COLORS,
);

/**
 * The sign of the branch of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { THREAD_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const THREAD_SIGN = Bitmap.parse(
	["x....x", ".x..x.", "..yy..", "xxyyxx", "..yy..", ".x..x.", "x....x"],
	{ palettes: THREAD_COVER },
);

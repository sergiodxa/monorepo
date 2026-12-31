/**
 * The small letter over somebody asleep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PASTIME_COLORS } from "./colors";

/** The letter of somebody asleep as it leaves their head. */
export const SMALL_LETTER = Bitmap.parse(
	["oooooo", "osssso", "ooosSo", "oosSoo", "osssso", "oooooo"],
	{ palettes: PASTIME_COLORS },
);

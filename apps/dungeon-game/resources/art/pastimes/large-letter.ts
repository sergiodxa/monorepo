/**
 * The large letter over somebody asleep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PASTIME_COLORS } from "./colors";

/** The letter of somebody asleep once it has climbed. */
export const LARGE_LETTER = Bitmap.parse(
	["oooooooo", "osssssso", "oooooSso", "..ooSso.", ".ooSsoo.", "ooSsoooo", "osssssso", "oooooooo"],
	{ palettes: PASTIME_COLORS },
);

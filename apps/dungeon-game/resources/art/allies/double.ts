/**
 * The double, drawn as the character with everything they wear: here is only the mask that stands for it in
 * the status and the color of its orders.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ILLUSION } from "../spells/illusion/colors";

import type { AllyLook } from "./look";

/** How the double looks. */
export const DOUBLE_LOOK = {
	light: "#ff9cd0",
	face: Bitmap.parse(
		[".oooooo.", "oppppcco", "opoopoco", "oppppcco", "opoooCco", ".oPPCCo.", "..oooo.."],
		{ palettes: { default: ILLUSION } },
	),
	isTwin: true,
} as const satisfies AllyLook;

/**
 * The decoy, drawn as the character with everything they wear: here is only the mask that stands for it in
 * the status and the color of its light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ILLUSION } from "../spells/illusion/colors";

import type { AllyLook } from "./look";

/** How the decoy looks. */
export const DECOY_LOOK = {
	light: "#ffc8e4",
	face: Bitmap.parse(
		[".oooooo.", "oppppppo", "opooopoo", "oppppppo", "opPooPpo", ".oPPPPo.", "..oooo.."],
		{ palettes: { default: ILLUSION } },
	),
	isTwin: true,
} as const satisfies AllyLook;

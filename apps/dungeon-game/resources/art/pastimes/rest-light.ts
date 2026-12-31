/**
 * The sign of a machine that rests.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PASTIME_COLORS } from "./colors";

/** The light of a machine at rest. */
export const REST_LIGHT = Bitmap.parse([".oo.", "oaao", "oaao", ".oo."], {
	palettes: PASTIME_COLORS,
});

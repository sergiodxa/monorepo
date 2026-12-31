/**
 * The smallest crystal there is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { CRYSTAL_COLORS } from "./crystal-colors";

/** A shard of a crystal. */
export const SHARD = Bitmap.parse(["..o..", ".owo.", "oxyyo", "oxyyo", ".oyo.", "..o.."], {
	palettes: CRYSTAL_COLORS,
});

/**
 * The rune Odin leaves over a foe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The rune. Whoever draws it gives it its light. */
export const RUNE = Bitmap.parse(["x...x", "xx..x", "x.x.x", "x..xx", "x...x", "x...x"], {
	palettes: { default: { x: "#ffffff" } },
});

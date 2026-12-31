/**
 * The notes that climb over whoever dances.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A note. Whoever draws it gives it its color. */
export const NOTE = Bitmap.parse(["..xx", "..x.", "..x.", "xxx.", "xxx."], {
	palettes: { default: { x: "#ffffff" } },
});

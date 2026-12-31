/**
 * The skulls under the name of a rival, one for each of its ranks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A skull. Whoever draws it gives it the color of the rank. */
export const SKULL = Bitmap.parse([".xxx.", "x.x.x", "xxxxx", ".x.x."], {
	palettes: { default: { x: "#ffffff" } },
});

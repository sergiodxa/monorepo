/**
 * The one tooth the Mimic shows under its lid while it plays to be a chest, whose root the edge of the lid covers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The tooth, white and lit from the left. */
export const TOOTH = Bitmap.parse(["owwwo", "owwIo", ".owo.", "..o.."], {
	palettes: { default: { edge: "#1d1626", white: "#fffaf0", shade: "#d8ccb8" } },
	keys: { o: "edge", w: "white", I: "shade" },
});

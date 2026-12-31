/**
 * The sign of a call for help, over who asks for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** An open hand. */
export const HAND = Bitmap.parse(
	[
		"......oooo......",
		"...ooowowoo.....",
		"...owowowowo....",
		"...owowowowo....",
		"...owowowowooo..",
		"...owowowowowo..",
		"...owwwwwwwowo..",
		"...owwwwwwwwwo..",
		"...owwwwwwwwo...",
		"....owwwwwwwo...",
		"....owwwwwwo....",
		".....owwwwwo....",
		".....oooooo.....",
	],
	{ palettes: { default: { o: "#1a1624", w: "#fff6e0" } } },
);

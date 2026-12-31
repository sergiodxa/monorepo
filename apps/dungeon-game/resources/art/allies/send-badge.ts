/**
 * The sign over the icon of a spell that sends its ally.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The arrow over the icon of a spell whose button sends its ally instead of calling it. */
export const SEND_BADGE = Bitmap.parse(
	[
		"....ooo...",
		"....oyoo..",
		"ooooowyoo.",
		"owwwwwwyoo",
		"owwwwwwwyo",
		"owyyyyyyoo",
		"oooooyyoo.",
		"....oyoo..",
		"....ooo...",
	],
	{
		palettes: { default: { o: "#0a0818", y: "#ffdf6a", w: "#fffbe0" } },
	},
);

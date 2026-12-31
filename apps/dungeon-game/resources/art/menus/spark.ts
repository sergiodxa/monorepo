/**
 * The spark of the title screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The spark beside what is new. */
export const SPARK = Bitmap.parse(
	["...g...", "...g...", "..gwg..", "ggwwwgg", "..gwg..", "...g...", "...g..."],
	{
		palettes: {
			default: {
				g: "#ffdf6a",
				w: "#ffffff",
			},
		},
	},
);

/**
 * The icon of the button that pauses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** Two bars. */
export const PAUSE = Bitmap.parse(
	[
		"................",
		"................",
		"...ooooo.ooooo..",
		"...owwlo.owwlo..",
		"...owwlo.owwlo..",
		"...owwlo.owwlo..",
		"...owwlo.owwlo..",
		"...owwlo.owwlo..",
		"...owwlo.owwlo..",
		"...owwlo.owwlo..",
		"...owwlo.owwlo..",
		"...owwlo.owwlo..",
		"...owwlo.owwlo..",
		"...ooooo.ooooo..",
		"................",
		"................",
	],
	{ palettes: INK },
);

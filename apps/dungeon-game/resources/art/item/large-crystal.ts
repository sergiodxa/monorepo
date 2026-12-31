/**
 * The largest crystal there is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { CRYSTAL_COLORS } from "./crystal-colors";

/** A crystal with others grown at its foot. */
export const LARGE_CRYSTAL = Bitmap.parse(
	[
		".....o.....",
		"....owo....",
		"...owxyo...",
		"..owwxyyo..",
		".owwxxyyyo.",
		".owwxxyyyo.",
		".owxxxyyyo.",
		".owxxxyyyo.",
		".oxxxxyyyo.",
		".oxxxyyyyo.",
		"..oxxyyyo..",
		"...oxyyo...",
		"....oyo....",
		".....o.....",
	],
	{ palettes: CRYSTAL_COLORS },
);

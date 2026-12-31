/**
 * The icon of the button that takes or uses something.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** An open hand, about to take something. */
export const TAKE = Bitmap.parse(
	[
		".......oo.......",
		"....ooossooo....",
		"...ossossosso...",
		"...ossossosso...",
		"...ossossossooo.",
		"...ossossossosso",
		"...ossossossosso",
		"ooosssssssssosso",
		"ossossssssssssso",
		"osssossssssssSo.",
		".osssssssssssSo.",
		"..osssssssssSSo.",
		"...osssssssSSo..",
		"....oSSSSSSSo...",
		"....oaaaaaaao...",
		"....ooooooooo...",
	],
	{ palettes: INK },
);

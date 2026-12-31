/**
 * The icon of armor that is sewn, with a palette for each paint.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { coatsOf } from "../coats";

/** A jerkin with laces and a belt. */
export const JERKIN_ICON = Bitmap.parse(
	[
		"................",
		"..oooo....oooo..",
		".oaaaoo..ooaaAo.",
		"oaaaaaoooopaaaAo",
		"oaapaaaLLaaapaAo",
		"oapAoaaLLaaoapAo",
		"oaAooaaLLaAooaAo",
		".oo.oaaLLaAo.oo.",
		"....obaLLaAo....",
		"....okkggkko....",
		"....oaaaaaAo....",
		"...oaaaaaaaAo...",
		"...oaaaooaaAo...",
		"...oAAAooAAAo...",
		"....ooo..ooo....",
		"................",
	],
	{ palettes: coatsOf("leather") },
);

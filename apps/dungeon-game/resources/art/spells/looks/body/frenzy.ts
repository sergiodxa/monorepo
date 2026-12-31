/**
 * The icon of the spell named frenzy, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { BODY_ICONS } from "./colors";

/** The icon of the spell named frenzy. */
export const FRENZY = Bitmap.parse(
	[
		"...y........y...",
		"....r..yy..r....",
		".ooo.r.yy.r.ooo.",
		"osswo..rr..owsso",
		"osssSo.rr.oSssso",
		"osoooo.rr.ooooso",
		"osssSo....oSssso",
		".osoSo.oo.oSoso.",
		".oSSo.orro.oSSo.",
		".obBoorrrrooBbo.",
		".oBboorwrRooboB.",
		"..oo..orRo..oo..",
		"r......oo......r",
		".rr....rr....rr.",
		"...rr..yy..rr...",
		".....y....y.....",
	],
	{ palettes: BODY_ICONS },
);

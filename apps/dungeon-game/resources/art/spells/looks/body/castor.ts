/**
 * The icon of the spell named castor, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { BODY } from "../../body/colors";

/** The colors of its branch with the ones only this icon has. */
const PALETTES = {
	default: { ...BODY, h: "#f0b848", l: "#ffe494", H: "#b87830", b: "#5c90e0", B: "#345cac" },
};

/** The icon of the spell named castor. */
export const CASTOR = Bitmap.parse(
	[
		".......y........",
		"......yyy.......",
		"...oooowoooo....",
		"..ohhlhyhhhho...",
		".ohlhhhhhhhhHo..",
		".owwwwwwwwwwwo..",
		".ohHoHhoHhoHHo..",
		".oHsssssssssHo..",
		"..osossssosoo...",
		"..ososssosso.oo.",
		"..osssssssSoosso",
		"oo.oSsoosSoossso",
		"ssooosssSoosssSo",
		"sssoobbbbooSSSo.",
		"sSsobbbbbBoooo..",
		"ooo.oooooooo....",
	],
	{ palettes: PALETTES },
);

/**
 * The icon of bare hands, for the place of a sword that is gone, with a palette for each skin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Skin } from "~/app/services/game/look";

import { SKINS } from "~/app/services/game/look";

import type { Palette } from "../../sprite";

import { SKIN_TONES } from "../../hero";
import { EDGE } from "../../icon-lines";

/** The colors of the fist: a skin in two tones, over the leather of its cuff. */
function colorsOf(skin: Skin): Palette {
	let [s, S] = SKIN_TONES[skin];
	return { o: EDGE, s, S, k: "#c08858", K: "#885030" };
}

/** The palette of each skin, by its name. The first one is the one it is drawn in. */
const PALETTES = {
	default: colorsOf(SKINS[0]),
	...(Object.fromEntries(SKINS.map((skin) => [skin, colorsOf(skin)])) as Record<Skin, Palette>),
};

/** A clenched fist, seen from the front, with its cuff. */
export const FIST_ICON = Bitmap.parse(
	[
		"................",
		"...oo.oo.oo.oo..",
		"..ossossossosso.",
		"..ossossossosso.",
		"..ossossossosso.",
		"..oSSoSSoSSoSSo.",
		".ooooooooooosso.",
		"..osssssssSossSo",
		"..oSSSSSSSossSo.",
		"...ooooooosssSo.",
		"....osssssssSo..",
		"....oSSSSSSSSo..",
		"....okkkkkkKKo..",
		"....okkkkkkKKo..",
		".....oooooooo...",
		"................",
	],
	{ palettes: PALETTES },
);

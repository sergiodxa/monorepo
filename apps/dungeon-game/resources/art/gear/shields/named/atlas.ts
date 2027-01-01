/**
 * The Weight of Atlas: the sphere of the sky, held by a great block of stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors it has both in a hand and in its icon. */
const COLORS = {
	w: "#a8d8ff",
	s: "#4078d8",
	S: "#284890",
	y: "#fff0a0",
	b: "#c8c4bc",
	g: "#98948c",
	G: "#6c6870",
	D: "#484450",
};

/** The shield as the character holds it, from the front, with the outline of everything held in a hand. */
export const ATLAS_SHIELD = Bitmap.parse(
	[
		"...oooo...",
		"..owssSo..",
		".owsysSSo.",
		".osssssSo.",
		".osyssySo.",
		"oosssSSSoo",
		"oboosSooGo",
		"obgGooGGDo",
		".obgGGGDo.",
		"..oooooo..",
	],
	{ palettes: { default: { ...COLORS, o: "#1d1626" } } },
);

/** The icon of the shield. */
export const ATLAS_SHIELD_ICON = Bitmap.parse(
	[
		".....oooooo.....",
		"...oowwsssSoo...",
		"..owwsssssssSo..",
		"..owssysssssSo..",
		".owssssssssySSo.",
		".osssssssssssSo.",
		".ossysssyssSSSo.",
		".ossssssssssSSo.",
		"ooosssssssySSooo",
		"oboosssssSSSoogo",
		"obbgoosSSSoogGDo",
		"obgggGoooogGGGDo",
		"obggDggggGGDGGDo",
		".obggDgGGGDGGDo.",
		"..oobgggGGGDoo..",
		"....oooooooo....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);

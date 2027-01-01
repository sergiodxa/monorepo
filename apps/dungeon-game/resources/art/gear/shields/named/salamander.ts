/**
 * The hide of a salamander stretched on a frame, which resists fire: black with orange spots, and its four
 * feet and its tail still on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors both drawings share, with the outline of the shield in a hand. */
const COLORS = {
	o: "#40180c",
	y: "#ffb030",
	a: "#f06818",
	k: "#30222c",
};

/** The hide as the character holds it, from the front. */
export const SALAMANDER_SHIELD = Bitmap.parse(
	[
		"ooo....ooo",
		"oyaooooayo",
		"oakkkkkkao",
		".okyakkko.",
		".okaakkko.",
		".okkkkyao.",
		"oakykkaaao",
		"oyakkkkayo",
		"ooookkoooo",
		"...oyao...",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the hide, with an edge the color of embers. */
export const SALAMANDER_SHIELD_ICON = Bitmap.parse(
	[
		"ooo..........ooo",
		"oyyo.oooooo.oyyo",
		"oyaaooaaaaooaayo",
		".oaaakkkkkkaaao.",
		"..oakkkkkkkkao..",
		"..oakyykkkkkao..",
		"..oakyaakkyyao..",
		"..oakkaakkyaao..",
		"..oakkkkkkkkao..",
		"..oakkkyykkkao..",
		".oaakkyyakkkaao.",
		"oyaaokyaakkoaayo",
		"oyyoookkkkoooyyo",
		"ooo..oakkao..ooo",
		"......oyao......",
		".......oo.......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);

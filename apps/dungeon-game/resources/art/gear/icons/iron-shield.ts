/**
 * The icon of the shield of iron.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The iron shield, with its rivets and its boss. */
export const IRON_SHIELD_ICON = Bitmap.parse(
	[
		".oooooooooooooo.",
		"obbbbbbbbbbbbaAo",
		"obDaaaaaaaaaDaAo",
		"obaaaaaaaaaaaaAo",
		"obaaaaooooaaaaAo",
		"obaaaobbaaoaaaAo",
		"obaaobbbaaAoaaAo",
		"obDaobbaaaAoDaAo",
		"obaaobaaaAAoaaAo",
		"obaaaoaAAAoaaAAo",
		"obaaaaooooaaaAAo",
		"oaaaaaaaaaaaaAAo",
		"oaDaaaaaaaaaDAAo",
		".oaaaaaaaaaAAAo.",
		"..oAAAAAAAAAAo..",
		"...oooooooooo...",
	],
	{ palettes: { default: { o: EDGE, b: "#c8d0dc", a: "#8890a4", A: "#5c6478", D: "#343a4c" } } },
);

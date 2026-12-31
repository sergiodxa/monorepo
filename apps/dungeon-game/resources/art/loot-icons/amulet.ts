/**
 * The icon of an amulet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { outline } from "../icon-lines";

import { JEWEL_GOLD } from "./jewel-gold";

/** A gold amulet with a green stone. */
export const AMULET = Bitmap.parse(
	outline([
		"................",
		"...ba......aA...",
		"..b..........A..",
		"..b..........A..",
		"..b..........A..",
		"...b........A...",
		"....ba....aA....",
		"......baaA......",
		"......baaA......",
		".....bwxxyA.....",
		"....bwxxxyyA....",
		"....bxxxxyyA....",
		".....axxyyA.....",
		"......ayyA......",
		".......AA.......",
		"................",
	]),
	{ palettes: { default: { ...JEWEL_GOLD, w: "#ffffff", x: "#68d8b0", y: "#288068" } } },
);

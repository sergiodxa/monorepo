/**
 * The icon of a ring.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { outline } from "../icon-lines";

import { JEWEL_GOLD } from "./jewel-gold";

/** A gold ring with a red stone. */
export const RING = Bitmap.parse(
	outline([
		"................",
		"................",
		"......wx........",
		".....wxxy.......",
		".....xxyy.......",
		"......xy........",
		"....bbaaaa......",
		"...ba....aA.....",
		"..ba......aA....",
		"..ba......aA....",
		"..ba......aA....",
		"..aa......AA....",
		"...aa....AA.....",
		"....aAAAAA......",
		"................",
		"................",
	]),
	{ palettes: { default: { ...JEWEL_GOLD, w: "#ffffff", x: "#f07088", y: "#a82c50" } } },
);

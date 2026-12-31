/**
 * The icon of the cestus in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { outline } from "../icon-lines";

import { METAL_ICONS } from "./weapon-colors";

/** A fist in a cestus, with metal over the knuckles. */
export const CESTUS = Bitmap.parse(
	outline([
		"................",
		"................",
		"...bb.bb.bb.....",
		"..baabaabaab....",
		"..baabaabaabss..",
		"..aAAaAAaAAasss.",
		"..GGGGGGGGGGsSs.",
		"..kkkkkkkkkssSs.",
		"..kKKkKKkKssSS..",
		"...kkkkkkkkSS...",
		"...KKkKKkKKk....",
		"....kkkkkkkk....",
		"....gggggggg....",
		"....kKkkKkkK....",
		"....KKKKKKKK....",
		"................",
	]),
	{ palettes: METAL_ICONS },
);

/**
 * The icon of the skull that casts spells, in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { outline } from "../icon-lines";

import { FOCUS_ICONS } from "./focus-colors";

/** A skull with a band of metal and a crystal in each eye. */
export const SKULL = Bitmap.parse(
	outline([
		"................",
		"....wwwwwwww....",
		"...wwwwwwwwwd...",
		"..wwwwwwwwwwdd..",
		"..gggggrrgggGG..",
		"..wwwwwwwwwwdd..",
		"..wwoooowoooowd.",
		"..wwoxyowoxyodd.",
		"..wwoyzowoyzodd.",
		"...wwoowwwoowd..",
		"....wwwoowwdd...",
		"....wwwwwwwdd...",
		"....wowwowwod...",
		"....wowwowwod...",
		".....dddddd.....",
		"................",
	]),
	{ palettes: FOCUS_ICONS },
);

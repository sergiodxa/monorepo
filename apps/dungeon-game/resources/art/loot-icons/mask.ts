/**
 * The icon of the mask that casts spells, in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { outline } from "../icon-lines";

import { FOCUS_ICONS } from "./focus-colors";

/** A theater mask of bone with a crooked smile, a band of metal and light behind its eyes. */
export const MASK = Bitmap.parse(
	outline([
		"................",
		"...gggggggggG...",
		"..gwwwwxywwwwG..",
		"..wwwwwyzwwwwd..",
		"..wwwwwwwwwwwd..",
		"..woooowwooood..",
		"..woxxowwoxxod..",
		"..wwoowwwwoowd..",
		"..wwwwwwdwwwwd..",
		"..wwwwwwddwwwd..",
		"..wwowwwwwwowd..",
		"...wwoowwoodd...",
		"....wwoooowd....",
		".....wwwwdd.....",
		"......dddd......",
		"................",
	]),
	{ palettes: FOCUS_ICONS },
);

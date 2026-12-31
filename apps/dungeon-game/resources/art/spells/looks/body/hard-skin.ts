/**
 * The icon of the spell named hard skin, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { BODY_ICONS } from "./colors";

/** The icon of the spell named hard skin. */
export const HARD_SKIN = Bitmap.parse(
	[
		"......oooo..y...",
		"....oorrrroywy..",
		"...orwwrrrRoy...",
		"...orwssssRo....",
		"...orssssSRo....",
		"...orssssSRo....",
		"...oRsSSSSRo....",
		".ooooRRRRRRoooo.",
		"orrrroRRRRorrrro",
		"rwwrrRooooorwwrR",
		"rwssSRo..orwssSR",
		"rsssSRo..orsssSR",
		"rsssSRo..orsssSR",
		"RSSSSRo..oRSSSSR",
		"oRRRRo....oRRRRo",
		".oooo......oooo.",
	],
	{ palettes: BODY_ICONS },
);

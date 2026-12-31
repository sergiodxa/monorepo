/**
 * The icon of the spell named sword rain, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FORGE_ICONS } from "./colors";

/** The icon of the spell named sword rain. */
export const SWORD_RAIN = Bitmap.parse(
	[
		".ofo.......ofo..",
		".obo.......obo..",
		"orrro..o..orrro.",
		".osmo.ofo..osmo.",
		".osmo.obo..osmo.",
		".osmoorrrooosmo.",
		".osmo.osmo.osmo.",
		".osmo.osmo.osmo.",
		"..oo..osmo..oo..",
		"..f...osmo...f..",
		"......osmo......",
		"......osmo......",
		".r..r.osmo.r..r.",
		"..rr...oo...rr..",
		"....rrr..rrr....",
		"................",
	],
	{ palettes: FORGE_ICONS },
);

/**
 * The icon of the spell named banner, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WAR_ICONS } from "./colors";

/** The icon of the spell named banner. */
export const BANNER = Bitmap.parse(
	[
		".......os.......",
		"......osmo......",
		"..oooooYBooooo..",
		".oyyyyyyyyyyyyo.",
		"..orrrrrrRRRRo..",
		"..orryrrrRyRRo..",
		"..orryyrryyRRo..",
		"..orrryyyyRRRo..",
		"..orrrryyRRRRo..",
		"..orrryyyyRRRo..",
		"..orryyrryyRRo..",
		"..orryrrrRyRRo..",
		"..orrrobBoRRRo..",
		"..orro.bBo.oRo..",
		"..oo..obBo..oo..",
		"......obBo......",
	],
	{ palettes: WAR_ICONS },
);

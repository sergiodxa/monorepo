/**
 * The icon of the spell named standard bearer, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WAR_ICONS } from "./colors";

/** The icon of the spell named standard bearer. */
export const STANDARD_BEARER = Bitmap.parse(
	[
		"..........os....",
		".........osmo...",
		"......oooooooooo",
		"..ooo.oyyyybyyyo",
		".obbbooryrrBRyRo",
		"obbbbBorrybByRRo",
		"obyyyyorrrybRRRo",
		"obsssmorrybByRRo",
		"osKsKmoryrrBRyRo",
		"osssmmorrobBoRRo",
		".ossmo.oo.bBo.oo",
		".orRRoooosbo....",
		"orrRRRRRosmo....",
		"orryRRooobBo....",
		"oRryRRo.obBo....",
		".ooooo..obBo....",
	],
	{ palettes: WAR_ICONS },
);

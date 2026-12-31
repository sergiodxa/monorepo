/**
 * The icon of the spell named battle cry, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WAR_ICONS } from "./colors";

/** The icon of the spell named battle cry. */
export const BATTLE_CRY = Bitmap.parse(
	[
		"................",
		"..........oo....",
		".........oryo...",
		"..ooo...o.oryo..",
		".osssoo.ro.oryo.",
		"osssssmo.ro.oryo",
		"osKssKso.oro.oro",
		"osssssso..ro.oro",
		"ossoooo...ro.oro",
		"osoKKKo...ro.oro",
		"ossoooo..oro.oro",
		"osssssmo.ro.oryo",
		".osssmo.ro.oryo.",
		"..oooo..o.oryo..",
		".........oryo...",
		"..........oo....",
	],
	{ palettes: WAR_ICONS },
);

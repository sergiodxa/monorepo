/**
 * The icon of the spell named iron beast, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_ICONS } from "./colors";

/** The icon of the spell named iron beast. */
export const IRON_BEAST = Bitmap.parse(
	[
		"oo............oo",
		"owo..........owo",
		"oswo........osmo",
		".osso.oooo.osmo.",
		".ossooswwsoosMo.",
		"..osssswssssMo..",
		"...oosswsmmoo...",
		"...osskkkmmMo...",
		"..oosswkmmmMoo..",
		"..oksrosmorMko..",
		"...orrosmorro...",
		"...osssmmmmMo...",
		"....osmmmmMo....",
		"....omkmmkMo....",
		".....oyMMyo.....",
		"......oyyo......",
	],
	{ palettes: METAL_ICONS },
);

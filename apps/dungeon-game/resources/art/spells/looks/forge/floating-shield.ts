/**
 * The icon of the spell named floating shield, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FORGE_ICONS } from "./colors";

/** The icon of the spell named floating shield. */
export const FLOATING_SHIELD = Bitmap.parse(
	[
		"................",
		"...oooooooooo...",
		"..offffffffffo..",
		"..ofsssrrmmmfo..",
		"..ofsssrrmmmfo..",
		"o.ofsssrrmmmfo.o",
		"r.ofrrrffrrrfo.r",
		"r.ofrrrffrrrfo.r",
		"ro.ofssrrmmfo.or",
		"or.ofssrrmmfo.ro",
		".ro.ofsrrmfo.or.",
		".oro.ofrrfo.oro.",
		"..orooffffooro..",
		"...oroooooroo...",
		"....orrrrrro....",
		".....oooooo.....",
	],
	{ palettes: FORGE_ICONS },
);

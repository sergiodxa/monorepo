/**
 * The icon of the spell named spikes, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EARTH_ICONS } from "./colors";

/** The icon of the spell named spikes. */
export const SPIKES = Bitmap.parse(
	[
		".......o........",
		".......oo.......",
		"......oeo.......",
		"......oeRo......",
		"..o...oeRo...o..",
		"..oo..oerRo..oo.",
		".oeo.oeerRo.oeRo",
		".oeRooeerRooeRRo",
		".oeRooeerRRoeRRo",
		"oeerRoeerrRoerRo",
		"oeerRoeerrRoerRo",
		"oeerReeerrReerRo",
		"oeerRRerrRRerRRo",
		".oooooooooooooo.",
		"..oo..ooo..ooo..",
		"................",
	],
	{ palettes: EARTH_ICONS },
);

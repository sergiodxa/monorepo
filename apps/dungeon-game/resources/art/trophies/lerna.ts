/**
 * The staff of Lerna in a hand, point up, held by the same grip as any other staff.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SERPENT } from "./colors";

/** Three heads of the Hydra on one shaft. */
export const LERNA = Bitmap.parse(
	[
		".oo.o.oo.",
		"oxgogogxo",
		"oggxgxggo",
		".oggGggo.",
		"..ogGgo..",
		"..oGgGo..",
		"...ogo...",
		"..oggGo..",
		"...oGo...",
		"...ogo...",
		"...oGo...",
		"...ogo...",
		"...ogo...",
		"...oGo...",
		"...ogo...",
		"...ogo...",
		"...oGo...",
		"...ogo...",
		"...ogo...",
		"...oGo...",
		"....o....",
	],
	{ palettes: { default: SERPENT } },
);

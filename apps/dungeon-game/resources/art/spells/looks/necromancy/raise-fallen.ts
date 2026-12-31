/**
 * The icon of the spell named raise fallen, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { NECROMANCY_ICONS } from "./colors";

/** The icon of the spell named raise fallen. */
export const RAISE_FALLEN = Bitmap.parse(
	[
		"................",
		"....oo.oo.......",
		"...obbobbo......",
		"...obbobbooo....",
		"...obbobbobbo...",
		"...obbobbobbo...",
		".ooobBobBobBo...",
		"obbobbbbbbbBo...",
		"obBobbbbbbbBo...",
		".obbbbbbbbbBo...",
		"..oobbbbbbBo....",
		"s...obBBBBo...s.",
		"Ss.sobbbbBo..sS.",
		"oSoSobBBBBoSoSoo",
		"oSSSoobbbooSSSSo",
		"oooooooooooooooo",
	],
	{ palettes: NECROMANCY_ICONS },
);

/**
 * The icon of the spell named blink, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PORTAL_ICONS } from "./colors";

/** The icon of the spell named blink. */
export const BLINK = Bitmap.parse(
	[
		".........ooo....",
		"........obbbo...",
		".......obnnnbo..",
		".ooo...obnnnnbo.",
		"obbboo.BnwnnnBo.",
		".oobbbooBnnnnBo.",
		"...oobbbbbonnBo.",
		"oooooobbbbwoonBo",
		"owwwwwwwwwwwoBBo",
		"oooooobbbbwoonBo",
		"...oobbbbbonnBo.",
		".oobbbooBnnnnBo.",
		"obbboo.oBnnwnBo.",
		".ooo...oBnnnBo..",
		"........oBBBo...",
		".........ooo....",
	],
	{ palettes: PORTAL_ICONS },
);

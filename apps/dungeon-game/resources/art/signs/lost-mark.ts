/**
 * The mark over a foe that lost sight of the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The mark, its outline and its light. */
export const LOST_MARK = Bitmap.parse(
	["xxxxx", "xlllx", "xxxlx", ".xlxx", ".xxx.", ".xlx.", ".xxx."],
	{ palettes: { default: { x: "#18281c", l: "#d8f0c8" } } },
);

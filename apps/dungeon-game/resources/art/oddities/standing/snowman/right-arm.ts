/**
 * What the snowman holds on its right.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { STANDING_COLORS } from "../colors";

/** What the snowman holds on its right. */
export const RIGHT_ARM: Bitmap = drawn(
	["....r.", "...r..", "yyyyy.", "yYyyY.", ".yyY..", ".yyY.."],
	STANDING_COLORS,
);

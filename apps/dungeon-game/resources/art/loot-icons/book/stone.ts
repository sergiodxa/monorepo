/**
 * The stone on the cover of a mage's book, where a grimoire has the sign of its element.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FOCUS_ICONS } from "../focus-colors";

/** The stone on the cover of a mage's book, where a grimoire has the sign of its element. */
export const STONE = Bitmap.parse(
	["...x...", "..xxy..", ".xxyyz.", "xxyyyzz", ".yyyzz.", "..yzz..", "...z..."],
	{ palettes: FOCUS_ICONS },
);

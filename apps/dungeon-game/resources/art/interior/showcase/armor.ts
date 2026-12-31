/**
 * An armor on show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHOWCASE_COLORS } from "./colors";

/** An armor on show. */
export const ARMOR: Bitmap = drawn(
	["s.....S", "sswsSSS", ".wssSS.", ".wssSS.", ".yyyzz.", ".ssSSS.", "ssS.SSS"],
	SHOWCASE_COLORS,
);

/**
 * A crown on show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHOWCASE_COLORS } from "./colors";

/** A crown on show. */
export const CROWN: Bitmap = drawn(
	["y..Y..y", "yy.Y.yy", "yYyryyz", "yYYyyzz", ".zzzzz."],
	SHOWCASE_COLORS,
);

/**
 * The clasp of the chest at home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { CHEST_COLORS } from "./colors";

/** The clasp of the chest at home. */
export const CLASP: Bitmap = drawn(
	["oooooooo", "oYYyyyzo", "oYyyyyzo", "oyyooyzo", "oyyooyzo", "oyyyoyzo", "oyzzzzzo", ".oooooo."],
	CHEST_COLORS,
);

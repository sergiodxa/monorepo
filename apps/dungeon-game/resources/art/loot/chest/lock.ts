/**
 * The lock of a chest, over the edge of the lid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { CHEST_COLORS } from "./colors";

/** The lock of a chest, over the edge of the lid. */
export const LOCK: Bitmap = drawn(
	[".oooooo.", "oyyyyyYo", "oyYYYYYo", "oyYooYYo", "oyYooYYo", "oyYYoYYo", "oYYYYYYo", ".oooooo."],
	CHEST_COLORS,
);

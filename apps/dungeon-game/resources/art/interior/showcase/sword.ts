/**
 * A sword on show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHOWCASE_COLORS } from "./colors";

/** A sword on show. */
export const SWORD: Bitmap = drawn(
	[
		"...w...",
		"...ws..",
		"...ws..",
		"...ws..",
		"...ws..",
		"...ws..",
		".zyyyz.",
		"...K...",
		"...y...",
	],
	SHOWCASE_COLORS,
);

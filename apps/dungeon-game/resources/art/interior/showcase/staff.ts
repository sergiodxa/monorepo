/**
 * A staff on show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHOWCASE_COLORS } from "./colors";

/** A staff on show. */
export const STAFF: Bitmap = drawn(
	[
		"..ppP..",
		"..pPP..",
		"...y...",
		"...h...",
		"...h...",
		"...h...",
		"...h...",
		"...h...",
		"..zzz..",
	],
	SHOWCASE_COLORS,
);

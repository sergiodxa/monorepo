/**
 * The clouds over the right pane of the window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { WINDOW_COLORS } from "./colors";

/** The clouds over the right pane of the window. */
export const HIGH_CLOUDS: Bitmap = drawn(
	["..........ww...", ".........wwwww.", "..ww....wwwwwww", ".wwwww....ccccc", "..ccc.........."],
	WINDOW_COLORS,
);

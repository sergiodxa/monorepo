/**
 * The cloud over the left pane of the window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { WINDOW_COLORS } from "./colors";

/** The cloud over the left pane of the window. */
export const LOW_CLOUD: Bitmap = drawn(
	["...............", "......www......", "....wwwwww.....", "..wwwwwwwww....", "...ccccccc....."],
	WINDOW_COLORS,
);

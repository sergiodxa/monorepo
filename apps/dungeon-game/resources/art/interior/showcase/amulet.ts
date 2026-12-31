/**
 * An amulet on show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHOWCASE_COLORS } from "./colors";

/** An amulet on show. */
export const AMULET: Bitmap = drawn(
	[".y...y.", ".y...y.", "..y.y..", "..yyy..", "..ccC..", "..cCC..", "...C..."],
	SHOWCASE_COLORS,
);

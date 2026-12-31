/**
 * A shell the sea left with Leviathan.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHORE_COLORS } from "./colors";

/** A shell the sea left with Leviathan. */
export const SHELL: Bitmap = drawn(
	[
		"....000....",
		"..00aba00..",
		".0abababb0.",
		"0abababab0.",
		"0bababab0..",
		".0bbabb0...",
		"..0bbb0....",
		"...000.....",
	],
	SHORE_COLORS,
);

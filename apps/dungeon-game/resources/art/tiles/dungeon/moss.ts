/**
 * Moss at the foot of the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { DUNGEON_PALETTES } from "../palettes";

/** Moss at the foot of the wall. */
export const MOSS: Bitmap = drawn(
	[
		"..nn.m.nm.",
		"nnmmmmmmmm",
		"mnmmMmmMmM",
		".mmM.mM.M.",
		".mM..mM...",
		"..m...M...",
		"..M.......",
	],
	DUNGEON_PALETTES[0]!,
);

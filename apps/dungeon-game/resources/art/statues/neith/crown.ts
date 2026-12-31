/**
 * The red crown of Neith, high at its back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The red crown of Neith, high at its back. */
export const CROWN: Bitmap = drawn(
	[
		"..........oo..",
		".........obAo.",
		".........obAo.",
		".........obAo.",
		".........obAo.",
		"........oobAo.",
		".......oobbAo.",
		"oooooooobbbAo.",
		"obccccbbbbAAo.",
		".obcccbbbbAAo.",
		".obbccbbbaAo..",
		"..oyzzzyyyYo..",
		"..oooooooooo..",
	],
	STATUE_COLORS,
);

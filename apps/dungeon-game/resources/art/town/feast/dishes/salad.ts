/**
 * A salad somebody brought to the feast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A salad somebody brought to the feast. */
export const SALAD: Bitmap = drawn(
	[
		"......000000......",
		"....00vvvvvv00....",
		"...0vuvEvuvEvv0...",
		"..0vEvuvEvuvEvw0..",
		"..0wwwwwwwwwwww0..",
		".0URRRRRRRRRRRRV0.",
		"..00000000000000..",
	],
	TOWN_PALETTE,
);

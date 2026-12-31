/**
 * The dumplings somebody brought to the feast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The dumplings somebody brought to the feast. */
export const DUMPLINGS: Bitmap = drawn(
	[
		"....00....00......",
		"...0vu0..0vu0.....",
		"..0vvvw00vvvw0....",
		"..0vvww00vvww0....",
		"...000uv0000......",
		"..0E0vvvw0EEF0....",
		".0EEE0000EEEFF0...",
		"..00000000000.....",
	],
	TOWN_PALETTE,
);

/**
 * A cake somebody brought to the feast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A cake somebody brought to the feast. */
export const CAKE: Bitmap = drawn(
	[
		"......0000........",
		"....00QQQQ00......",
		"...0QRQQQQRQ0.....",
		"..0AAAAAAAAAA0....",
		"..0vCvvCvvCvv0....",
		"..0BBBBBBBBBB0....",
		".0RRRRRRRRRRRR0...",
		"..000000000000....",
	],
	TOWN_PALETTE,
);

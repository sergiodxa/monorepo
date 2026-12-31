/**
 * A pot of stew somebody brought to the feast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A pot of stew somebody brought to the feast. */
export const STEW: Bitmap = drawn(
	[
		"...000000000......",
		"..0666666666770...",
		".006IJxIJxIJ6700..",
		"070066666667700700",
		"000667777777780000",
		"..0677777777780...",
		"...08888888880....",
		"....000000000.....",
	],
	TOWN_PALETTE,
);

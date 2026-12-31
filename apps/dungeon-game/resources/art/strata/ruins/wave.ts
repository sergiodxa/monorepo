/**
 * The wave carved along the top of the walls, sixteen pixels wide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** The wave carved along the top of the walls, sixteen pixels wide. */
export const WAVE: Bitmap = drawn(
	[
		"....EEEEE.......",
		"..EEBBBBDE......",
		".EBBEEEEBDE.....",
		".EBEDCCDEBD.....",
		"EBBEDCEBEBDE....",
		"EBE.DDEBEBDE...E",
		"BBE..EEEBDEBEEEB",
		"BE....EBBEEBBBBB",
	],
	PALETTE,
);

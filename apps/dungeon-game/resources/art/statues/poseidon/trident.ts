/**
 * The trident of Poseidon, from its three points down to where the shaft begins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The trident of Poseidon, from its three points down to where the shaft begins. */
export const TRIDENT: Bitmap = drawn(
	[
		".....o.....",
		"....ozo....",
		".o..ozo..o.",
		"ozo.oyo.ozo",
		"ozoozyYoozo",
		"oyooozooyYo",
		"oyo.oyo.oYo",
		"ozyoozooyYo",
		".ozyyzyyYo.",
		"..ooyyYoo..",
		"...ozyYo...",
		"....ooo....",
	],
	STATUE_COLORS,
);

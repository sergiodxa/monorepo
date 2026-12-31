/**
 * The key that Hecate holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The key that Hecate holds. */
export const KEY: Bitmap = drawn(
	[
		"..oooo..",
		".ozyyYo.",
		".oyooyo.",
		".oyooyo.",
		"..oyYo..",
		"..oyo...",
		"..oyyyo.",
		"..oyo...",
		"..oyyyo.",
		"...ooo..",
	],
	STATUE_COLORS,
);

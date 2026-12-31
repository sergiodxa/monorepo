/**
 * The mask that smiles in the hand of Loki.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The mask that smiles in the hand of Loki. */
export const MASK: Bitmap = drawn(
	[
		"..oooooo..",
		".ozyyyyYo.",
		"ozyyyyyyYo",
		"ozooyyooYo",
		"oyyyyyyyYo",
		"oyyyzyyyYo",
		"oyoyyyyoYo",
		".oyooooYo.",
		"..oyyYYo..",
		"...oooo...",
	],
	STATUE_COLORS,
);

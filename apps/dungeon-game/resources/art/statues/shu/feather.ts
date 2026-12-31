/**
 * The feather Shu wears on his head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The feather Shu wears on his head. */
export const FEATHER: Bitmap = drawn(
	["..ooo.", ".occbo", "occcbo", "ocbcbo", "occcao", ".ocbao", ".ocbo.", "..obo.", "..obo."],
	STATUE_COLORS,
);

/**
 * A spike of ice that grew from the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A spike of ice that grew from the floor. */
export const SPIKE: Bitmap = drawn(
	["...o...", "..oTo..", "..oAo..", ".oTADo.", ".oABDo.", "oTABDDo", ".ooooo."],
	PALETTE,
);

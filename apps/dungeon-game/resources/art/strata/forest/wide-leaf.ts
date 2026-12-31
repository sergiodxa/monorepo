/**
 * A wide leaf on the floor of the forest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A wide leaf on the floor of the forest. */
export const WIDE_LEAF: Bitmap = drawn(["ol..", "kool", ".ko."], PALETTE);

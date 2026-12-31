/**
 * A lump of slag, still warm.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A lump of slag, still warm. */
export const SLAG: Bitmap = drawn(["..ooo..", ".okklo.", "okkllqo", "olqqqqo", ".ooooo."], PALETTE);

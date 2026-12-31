/**
 * A dry stalk in the earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A dry stalk in the earth. */
export const DRY_STALK: Bitmap = drawn(["f...f", ".b.b.", ".bbb."], PALETTE);

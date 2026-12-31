/**
 * A spore that glows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A spore that glows. */
export const SPORE: Bitmap = drawn([".4.", "454", ".4."], PALETTE);

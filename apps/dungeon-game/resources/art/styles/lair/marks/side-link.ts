/**
 * A link of a chain from its side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A link of a chain from its side. */
export const SIDE_LINK: Bitmap = drawn([".0M0.", ".0M0.", ".0N0.", ".0n0.", ".0n0."], PALETTE);

/**
 * A piece of a broken jar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A piece of a broken jar. */
export const SHERD: Bitmap = drawn([".00..", "0CB0.", "0DCB0", ".0000"], PALETTE);

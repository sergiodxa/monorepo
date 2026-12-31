/**
 * A cinder, still lit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A cinder, still lit. */
export const CINDER: Bitmap = drawn([".00.", "0cb0", "0r30", ".00."], PALETTE);

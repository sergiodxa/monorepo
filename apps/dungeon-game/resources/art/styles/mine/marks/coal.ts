/**
 * A piece of coal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A piece of coal. */
export const COAL: Bitmap = drawn([".0E0.", "0DE00", "0E000", ".000."], PALETTE);

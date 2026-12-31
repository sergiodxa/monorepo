/**
 * A small daisy of the lawn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A small daisy of the lawn. */
export const DAISY: Bitmap = drawn([".w.w.", "wwyww", ".yyy.", "wwyww", ".w.w."], PALETTE);

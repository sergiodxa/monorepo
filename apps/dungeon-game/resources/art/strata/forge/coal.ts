/**
 * A piece of coal, still lit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A piece of coal, still lit. */
export const COAL: Bitmap = drawn([".oo.", "olko", "oq3o", ".oo."], PALETTE);

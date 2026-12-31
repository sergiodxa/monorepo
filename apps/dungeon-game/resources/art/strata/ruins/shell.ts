/**
 * A pearl in its shell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A pearl in its shell. */
export const SHELL: Bitmap = drawn(["..oo..", ".oABo.", "oABABo", "oBABDo", ".oooo."], PALETTE);

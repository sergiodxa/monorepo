/**
 * A small heap of salt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { LAIR_PALETTE } from "../lair-palette";

/** A small heap of salt. */
export const HEAP: Bitmap = drawn([".gh..", "ghhhu", ".uuv."], LAIR_PALETTE);

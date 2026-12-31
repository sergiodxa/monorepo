/**
 * A snowflake.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A snowflake. */
export const FLAKE: Bitmap = drawn(["..g..", "g.g.g", ".ggg.", "g.g.g", "..g.."], PALETTE);

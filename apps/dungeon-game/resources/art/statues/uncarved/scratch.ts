/**
 * The scratch of a chisel on a block nobody carved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The scratch of a chisel on a block nobody carved. */
export const SCRATCH: Bitmap = drawn(["..D", ".Dc", "Dc."], STATUE_COLORS);

/**
 * A patch of moss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A patch of moss. */
export const MOSS: Bitmap = drawn([".mm.", "mnmm", ".mn."], PALETTE);

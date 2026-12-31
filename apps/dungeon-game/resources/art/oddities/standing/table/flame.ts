/**
 * The flame of the candle on the table.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { STANDING_COLORS } from "../colors";

/** The flame of the candle on the table. */
export const FLAME: Bitmap = drawn([".y.", "yyY", "yoY", ".o."], STANDING_COLORS);

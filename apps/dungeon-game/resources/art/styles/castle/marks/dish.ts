/**
 * The dish of gold a candle stands on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The dish of gold a candle stands on. */
export const DISH: Bitmap = drawn(["0UTTU0", ".0UU0.", "..00.."], PALETTE);

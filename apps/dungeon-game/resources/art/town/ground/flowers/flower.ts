/**
 * A flower of the grass with red petals, which a patch gives its own color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A flower of the grass with red petals, which a patch gives its own color. */
export const FLOWER: Bitmap = drawn([".R.", "RuR", ".R.", ".K.", "KdK"], TOWN_PALETTE);

/**
 * The flower of a water lily.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The flower of a water lily. */
export const BLOOM: Bitmap = drawn([".pp.pp.", "ppqqqpp", ".pqqqp.", "..ppp.."], PALETTE);

/**
 * A twig.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A twig. */
export const TWIG: Bitmap = drawn(["G.....", ".GH...", "..HGG.", "...I.H"], PALETTE);

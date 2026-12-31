/**
 * Blades of grass that caught the light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** Blades of grass that caught the light. */
export const BLADES: Bitmap = drawn(["f...f", ".f.f.", ".bfb."], PALETTE);

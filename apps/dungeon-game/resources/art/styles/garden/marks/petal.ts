/**
 * Petals the wind left on the lawn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** Petals the wind left on the lawn. */
export const PETAL: Bitmap = drawn(["PP.", "PQQ", ".Q."], PALETTE);

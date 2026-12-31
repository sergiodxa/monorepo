/**
 * The egg of a snake.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The egg of a snake. */
export const EGG: Bitmap = drawn([".00.", "0TU0", "0TU0", "0UV0", ".00."], PALETTE);

/**
 * The crown of the king who lies deeper in the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The crown of the king who lies deeper in the wall. */
export const DEEP_CROWN: Bitmap = drawn(["Q.QQ.Q", "QQQQQQ", "qQQQQq"], PALETTE);

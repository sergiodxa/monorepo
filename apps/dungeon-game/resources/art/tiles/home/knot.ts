/**
 * A knot in the wood of a board.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { HOME_PALETTE } from "../palettes";

/** A knot in the wood of a board. */
export const KNOT: Bitmap = drawn(
	["..cccc..", ".cbaabc.", "cbaddabc", "cbadddbc", ".cbaabc.", "..cccc.."],
	HOME_PALETTE,
);

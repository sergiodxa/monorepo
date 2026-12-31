/**
 * The last link of a chain, pulled open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The last link of a chain, pulled open. */
export const OPEN_LINK: Bitmap = drawn(
	["0MM..M0", "M0...0n", "M0...00", "Mn0....", "0nnn0.."],
	PALETTE,
);

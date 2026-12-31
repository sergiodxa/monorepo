/**
 * The sign of Poseidon on the base of the statue: his trident.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Poseidon on the base of the statue: his trident. */
export const SIGN: Bitmap = drawn(
	["y...yy...y", "y...yy...y", "yy..yy..yy", ".yyyyyyyy.", "....yy....", "....yy...."],
	STATUE_COLORS,
);

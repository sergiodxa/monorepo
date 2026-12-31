/**
 * The sign of Thor on the base of the statue: his hammer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Thor on the base of the statue: his hammer. */
export const SIGN: Bitmap = drawn(
	[".yyyyyyyy.", ".yyyyyyyy.", ".yyyyyyyy.", "....yy....", "....yy....", "....yy...."],
	STATUE_COLORS,
);

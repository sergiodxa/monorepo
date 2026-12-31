/**
 * The sign of Hephaestus on the base of the statue: a hammer over an anvil.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Hephaestus on the base of the statue: a hammer over an anvil. */
export const SIGN: Bitmap = drawn(
	[".yyyyyy...", ".yyyyyy...", "...yy.....", "...yy.....", "yyyyyyyyyy", "..yyyyyy.."],
	STATUE_COLORS,
);

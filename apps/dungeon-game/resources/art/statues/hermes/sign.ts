/**
 * The sign of Hermes on the base of the statue: a staff with wings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Hermes on the base of the statue: a staff with wings. */
export const SIGN: Bitmap = drawn(
	["yy......yy", ".yyy..yyy.", "..yyyyyy..", "...yzzy...", "..yyyyyy..", ".yy....yy."],
	STATUE_COLORS,
);

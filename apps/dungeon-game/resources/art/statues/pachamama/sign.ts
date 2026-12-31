/**
 * The sign of Pachamama on the base of the statue: a mountain.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Pachamama on the base of the statue: a mountain. */
export const SIGN: Bitmap = drawn(
	["....yy....", "...yzzy...", "..yyyyyy..", "..yzYYzy..", "yyyyyyyyyy", "yzYzzzzYzy"],
	STATUE_COLORS,
);

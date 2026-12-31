/**
 * The sign of Morrigan on the base of the statue: a crow with its wings open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Morrigan on the base of the statue: a crow with its wings open. */
export const SIGN: Bitmap = drawn(
	["yy......yy", ".yyy..yyy.", "..yyyyyy..", "yyyoyyyy..", "...yyyyyy.", "....yy.yyy"],
	STATUE_COLORS,
);

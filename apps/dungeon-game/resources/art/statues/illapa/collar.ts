/**
 * The golden collar of Illapa.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The golden collar of Illapa. */
export const COLLAR: Bitmap = drawn(
	["yyyyyyyyyyy", ".yYyYyYyYy.", "..yyzzzyy..", "...yzLzy...", "....yyy...."],
	STATUE_COLORS,
);

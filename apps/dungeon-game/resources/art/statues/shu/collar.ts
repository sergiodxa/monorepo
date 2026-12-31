/**
 * The wide collar of Shu.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The wide collar of Shu. */
export const COLLAR: Bitmap = drawn(
	[".yyyyyyyyy.", "yYyYyYyYyYy", ".yyyyyyyyy.", "...yyyyy..."],
	STATUE_COLORS,
);

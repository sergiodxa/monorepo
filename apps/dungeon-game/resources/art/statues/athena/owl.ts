/**
 * The face of an owl on the shield of Athena.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The face of an owl on the shield of Athena. */
export const OWL: Bitmap = drawn(
	[".yo.oy.", "yyyyyyy", "yoyyyoy", "yyyYyyy", ".yyyyy.", "..yYy.."],
	STATUE_COLORS,
);

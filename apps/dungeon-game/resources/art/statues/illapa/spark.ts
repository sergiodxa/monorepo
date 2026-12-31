/**
 * The spark at the end of the sling of Illapa.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The spark at the end of the sling of Illapa. */
export const SPARK: Bitmap = drawn(
	["....oo", "..oolo", ".olllo", "olllo.", ".oollo", "..olo.", "..oo.."],
	STATUE_COLORS,
);

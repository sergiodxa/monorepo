/**
 * The crown of Amaterasu, with the rays of the sun.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The crown of Amaterasu, with the rays of the sun. */
export const CROWN: Bitmap = drawn(
	["..o..oo..o..", ".oyooyyooyo.", ".oyyyzzyyyo.", ".oyyyyyyyyo.", "..oooooooo.."],
	STATUE_COLORS,
);

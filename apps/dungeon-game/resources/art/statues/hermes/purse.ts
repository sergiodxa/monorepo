/**
 * The purse of Hermes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The purse of Hermes. */
export const PURSE: Bitmap = drawn(
	["..oooo..", ".oyYYYo.", "oyzyyYYo", "oyyyyYYo", ".oYYYYo.", "..oooo.."],
	STATUE_COLORS,
);

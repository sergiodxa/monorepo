/**
 * The hat of Hermes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The hat of Hermes. */
export const HAT: Bitmap = drawn(
	["...oooooo...", "..obccbbao..", ".obccbbbaao.", "obbbbbbbaaao", "oDDDDDDDDDDo", ".oooooooooo."],
	STATUE_COLORS,
);

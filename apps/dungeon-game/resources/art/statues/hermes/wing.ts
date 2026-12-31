/**
 * A wing of the hat of Hermes, the left one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** A wing of the hat of Hermes, the left one. */
export const WING: Bitmap = drawn(
	["oo......", "ocoo....", "obccoo..", ".obbcco.", "..oabbbo", "...ooaao", ".....ooo"],
	STATUE_COLORS,
);

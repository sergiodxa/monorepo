/**
 * The torc in the hand of Cernunnos.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The torc in the hand of Cernunnos. */
export const TORC: Bitmap = drawn(
	["..oooo..", ".ozyyYo.", "ozo..oYo", "oyo..oYo", "oyo..oYo", "oyyooYYo", ".oyyYYo.", "..oooo.."],
	STATUE_COLORS,
);

/**
 * The dagger of Loki.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The dagger of Loki. */
export const DAGGER: Bitmap = drawn(
	["..o..", ".ozo.", ".oyo.", ".oyo.", ".oyo.", "ozyYo", ".oDo.", ".ooo."],
	STATUE_COLORS,
);

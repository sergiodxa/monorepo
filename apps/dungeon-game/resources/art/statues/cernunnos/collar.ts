/**
 * The torc around the neck of Cernunnos.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The torc around the neck of Cernunnos. */
export const COLLAR: Bitmap = drawn(
	["ozyyoooooyyYo", ".ozyyyyyyyYo.", "..ooooooooo.."],
	STATUE_COLORS,
);

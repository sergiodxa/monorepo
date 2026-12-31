/**
 * The hair of Cernunnos.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The hair of Cernunnos. */
export const HAIR: Bitmap = drawn(
	["..oooooo..", ".oDAAAADo.", "oDADDDDADo", "oAD....DAo", "oD......Do", "oD......Do"],
	STATUE_COLORS,
);

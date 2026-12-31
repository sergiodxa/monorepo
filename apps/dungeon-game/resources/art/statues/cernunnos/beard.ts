/**
 * The beard of Cernunnos.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The beard of Cernunnos. */
export const BEARD: Bitmap = drawn(
	["oDbDDDbDo", "oADAADADo", ".oDADADo.", "..oDDDo..", "...ooo..."],
	STATUE_COLORS,
);

/**
 * The sign of Loki on the base of the statue: a mouth that smiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The sign of Loki on the base of the statue: a mouth that smiles. */
export const SIGN: Bitmap = drawn(
	["yyyyyyyyyy", "y..y..y..y", "y........y", ".y.y..y.y.", "..y.yy.y..", "...yyyy..."],
	STATUE_COLORS,
);

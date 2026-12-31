/**
 * The buckles of the brace on the leg of Hephaestus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The buckles of the brace on the leg of Hephaestus. */
export const BUCKLES: Bitmap = drawn(
	["oyo.oyo", "oyyyyYo", "oyo.oyo", "oyyyyYo", "oyo.oyo"],
	STATUE_COLORS,
);

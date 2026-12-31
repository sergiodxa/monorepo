/**
 * The light the guardian holds, round and brighter towards its middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The light the guardian holds, round and brighter towards its middle. */
export const GLOW: Bitmap = drawn(
	["..oooo..", ".oyzzyo.", "oyzcczyo", "oyzcczyo", ".oyzzyo.", "..oooo.."],
	STATUE_COLORS,
);

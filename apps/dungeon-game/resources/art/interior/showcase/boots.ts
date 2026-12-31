/**
 * A pair of boots on show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHOWCASE_COLORS } from "./colors";

/** A pair of boots on show. */
export const BOOTS: Bitmap = drawn(
	[".s..s..", ".s..s..", ".sS.sS.", ".ssSssS", ".zzzzzz"],
	SHOWCASE_COLORS,
);

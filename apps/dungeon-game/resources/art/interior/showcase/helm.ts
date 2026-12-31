/**
 * A helm on show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHOWCASE_COLORS } from "./colors";

/** A helm on show. */
export const HELM: Bitmap = drawn(
	["..sss..", ".swssS.", ".wssSS.", ".ssSSS.", ".yyyyz.", ".sU.US.", ".sU.US."],
	SHOWCASE_COLORS,
);

/**
 * A toadstool.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A toadstool. */
export const TOADSTOOL: Bitmap = drawn(
	[".xxx.", "xgxxx", "zxxgz", ".wwz.", ".wz..", ".dd.."],
	PALETTE,
);

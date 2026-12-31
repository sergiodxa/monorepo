/**
 * The sword on a banner, with its point up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The sword on a banner, with its point up. */
export const SWORD: Bitmap = drawn(
	[
		"...00...",
		"..0gg0..",
		"..0gV0..",
		"..0gV0..",
		"..0gV0..",
		"..0gV0..",
		"..0gV0..",
		"..0gV0..",
		"..0gV0..",
		"..0gV0..",
		"..0gV0..",
		"00000000",
		"0uuuuvv0",
		"00000000",
		"..0ww0..",
		"..0ww0..",
		"..0uv0..",
		"...00...",
	],
	TOWN_PALETTE,
);

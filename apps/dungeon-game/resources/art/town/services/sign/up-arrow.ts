/**
 * The arrow on the sign of the lift.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The arrow on the sign of the lift. */
export const UP_ARROW: Bitmap = drawn(
	[
		"....00....",
		"...0uv0...",
		"..0uvvw0..",
		".000vw000.",
		"...0vw0...",
		"...0vw0...",
		"...0vw0...",
		"...0000...",
	],
	TOWN_PALETTE,
);

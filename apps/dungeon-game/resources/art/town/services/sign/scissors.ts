/**
 * The scissors on the sign of the barber.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The scissors on the sign of the barber. */
export const SCISSORS: Bitmap = drawn(
	[
		".000..000.",
		".0g0..0g0.",
		"..0600670.",
		"...06670..",
		"...00000..",
		"..0300030.",
		".030..0030",
		"..0....00.",
	],
	TOWN_PALETTE,
);

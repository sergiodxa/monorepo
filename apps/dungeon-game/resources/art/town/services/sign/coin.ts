/**
 * The coin on the sign of the bank.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The coin on the sign of the bank. */
export const COIN: Bitmap = drawn(
	[
		"...0000...",
		"..0uuuu0..",
		".0uvvvvw0.",
		".0uv00vw0.",
		".0uv00vw0.",
		".0uvvvvw0.",
		"..0wwww0..",
		"...0000...",
	],
	TOWN_PALETTE,
);

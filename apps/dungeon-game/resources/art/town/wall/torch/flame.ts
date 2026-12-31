/**
 * The flame of a torch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The flame of a torch. */
export const FLAME: Bitmap = drawn(
	[
		"....0....",
		"...0y0...",
		"..0yx0...",
		"..0xux0..",
		".0yxuxy0.",
		".0xuuux0.",
		".0xuAux0.",
		"..0xuu0..",
		"...000...",
	],
	TOWN_PALETTE,
);

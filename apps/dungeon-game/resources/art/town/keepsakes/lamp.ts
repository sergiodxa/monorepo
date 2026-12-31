/**
 * A lamp to hang in the town, whose `1`, `2` and `3` take the hues of each one of its set.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A lamp to hang in the town, whose `1`, `2` and `3` take the hues of each one of its set. */
export const LAMP: Bitmap = drawn(
	[
		".......00.......",
		".......0........",
		".....000000.....",
		"....01222230....",
		"...0122222230...",
		"...0000000000...",
		"...0NNOOOOPP0...",
		"...0NOOOOOOP0...",
		"...0NOOOOOOP0...",
		"...0NOOOOOOP0...",
		"...0NNOOOOPP0...",
		"...0000000000...",
		"....01222230....",
		".....000000.....",
	],
	TOWN_PALETTE,
);

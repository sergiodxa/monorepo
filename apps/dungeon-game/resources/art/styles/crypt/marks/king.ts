/**
 * A king in his niche behind a sheet of ice: his crown, his beard and his hands over a sword.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A king in his niche behind a sheet of ice: his crown, his beard and his hands over a sword. */
export const KING: Bitmap = drawn(
	[
		"...y.yy.y...",
		"...yyyyyy...",
		"...VyyyyV...",
		"..0ssssss0..",
		"..0s0ss0s0..",
		"..0ssssss0..",
		"..0wwwwww0..",
		".00wwwwww00.",
		"0rr0wwww0rr0",
		"0rrr0ww0rrr0",
		"0rrrr00rrrR0",
		"0rrryssyrrR0",
		"0rrr0ss0rrR0",
		".0rr0NN0rR0.",
		".0rr0NN0rR0.",
		".0rr0NN0rR0.",
		".0rr0NN0rR0.",
		".0rR0NN0RR0.",
		".0rR0NN0RR0.",
		"..0000000...",
	],
	PALETTE,
);

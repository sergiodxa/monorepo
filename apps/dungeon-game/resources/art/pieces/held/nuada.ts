/**
 * The sword of Nuada in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The sword of Nuada: a blade of light with a hand of silver under it. */
export const NUADA = Bitmap.parse(
	[
		"....l....",
		"...lwl...",
		"...lwl...",
		"..lwwyl..",
		"..lwwyl..",
		"..lwwyl..",
		"..lwwyl..",
		"..lwwyl..",
		"..lwwyl..",
		"o.osos.o.",
		"osoSSSoso",
		".osSbSso.",
		"..osSso..",
		"...oko...",
		"...oko...",
		"...oso...",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.nuada } } },
);

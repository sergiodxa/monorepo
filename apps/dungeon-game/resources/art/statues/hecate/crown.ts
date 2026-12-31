/**
 * The crown that Hecate's three faces share, open towards its top, with the moon over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The crown that Hecate's three faces share, open towards its top, with the moon over it. */
export const CROWN: Bitmap = drawn(
	[
		"......yy....yy......",
		"......zy....zy......",
		"......ozy..zyo......",
		".......ozzzyo.......",
		".ooooooooooooooooo..",
		"oczccbzbbbbzbaazaAo.",
		".occcbbbbbbbbaaaAo..",
		".oyzzzyyyyyyyyyYYo..",
		"..ooooooooooooooo...",
	],
	STATUE_COLORS,
);

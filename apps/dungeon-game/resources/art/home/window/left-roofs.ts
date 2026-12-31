/**
 * The roofs of the city through the left pane of the window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { WINDOW_COLORS } from "./colors";

/** The roofs of the city through the left pane of the window. */
export const LEFT_ROOFS: Bitmap = drawn(
	[
		"....y..........",
		"....R.....y....",
		"...rrR...rRR...",
		"..rrrRR.rrRRR..",
		".rrrrRRRrrrRRR.",
		"pppyppRpppyppRP",
		"pppppPPppppPPPP",
		"pypppPPpyppPPPP",
		"pppppPPppppPPPP",
	],
	WINDOW_COLORS,
);

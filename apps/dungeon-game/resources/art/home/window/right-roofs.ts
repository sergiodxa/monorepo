/**
 * The roofs of the city through the right pane of the window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { WINDOW_COLORS } from "./colors";

/** The roofs of the city through the right pane of the window. */
export const RIGHT_ROOFS: Bitmap = drawn(
	[
		"...........y...",
		"...........R...",
		"....R.....rrR..",
		"...rrR...rrrRR.",
		"..rrrRR.rrrrRRR",
		".rrrrRRRppyppPP",
		"ppyppPPPpppppPP",
		"pppppPPPpyppyPP",
		"ppyppPPPpppppPP",
	],
	WINDOW_COLORS,
);

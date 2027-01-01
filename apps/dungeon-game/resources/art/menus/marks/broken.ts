/**
 * What takes the place of the face in a game that cannot be read, in the list of the games.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A page torn in two, as large as a face. */
export const BROKEN = Bitmap.parse(
	[
		"..................",
		"...pppppppp.......",
		"...pppppppppp.....",
		"...ppddddppppp....",
		"...pppppppppppp...",
		"...ppddddddddpp...",
		"...pppppppppppp...",
		"...pp.pppp.pppp...",
		"...p...pp...ppp...",
		"........p....pp...",
		"...p.........p....",
		"..ppp...p.........",
		"..pppp.ppp...p....",
		"..ppppppppp.ppp...",
		"..ppddddddddppp...",
		"..pppppppppppp....",
		"..pppppppppppp....",
		"..................",
	],
	{ palettes: { default: { p: "#8a90b8", d: "#3c4270" } } },
);

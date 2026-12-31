/**
 * The icon of the crystals the character gathers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The shard of blue crystal the dungeon gives. */
export const CRYSTAL_ICON = Bitmap.parse(
	[
		".......oo.......",
		"......owxo......",
		".....owwxyo.....",
		"....owwxxyyo....",
		"....owwxxyyo....",
		"....owwxxyyo.o..",
		".oo.owwxxyyoowo.",
		"owxoowwxxyyowxyo",
		"owxyowwxxyyowxyo",
		"owxyowxxxyyowxyo",
		"owxyowxxxyyowxyo",
		"oxxyoxxxyyyoxyyo",
		".oxyoxxxyyyoxyo.",
		"..oyyoxxyyoyyo..",
		"...oooxyyyooo...",
		".....oooooo.....",
	],
	{ palettes: { default: { o: EDGE, w: "#f2ffff", x: "#7de8ff", y: "#4a8df0" } } },
);

/**
 * What the set of Illapa puts on the head, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { PALETTES } from "../god-palettes/illapa";

/** What the set of Illapa puts on the head. */
export const ILLAPA_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { w: "b" },
	front: Bitmap.parse(
		[
			".yy........yY.",
			"yy....yy....yY",
			".yY..yy...yY..",
			"yy.y..yY.y.yY.",
			".yYyYyy.yYyY..",
			"bybYbywwYbYbyB",
			"YbYbYYwwYYbYbY",
			"BBBBBBBBBBBBBB",
			"DDDDDDDDDDDDDD",
		],
		{ palettes: PALETTES },
	),
};

/**
 * The crown of the lich, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";

/** Its colors, by their letters. */
const PALETTES = {
	default: { ...ON_FIGURE, b: "#fcf4dc", B: "#c8b898", D: "#887860", x: "#90ff68" },
};

/** The crown of the lich. */
export const LICH: CrownShape = {
	colors: PALETTES.default,
	front: Bitmap.parse(
		[
			".b..........b.",
			".bb..bbbb..bB.",
			"..b.bbbbbb.b..",
			"..bBbxbbxbbB..",
			"b.bBbxbbxBbB.b",
			"bb.bBbDDbBb.bB",
			"bBbbBbbbBBbbBB",
			"DBBDDBDBDDBBDD",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"b.............",
			"bb....b..bbb..",
			".bB..bB.bbbbb.",
			".bB..bB.bbbbxb",
			"..bB.bB.bbbbxb",
			"bb.bBbBbBbbbDb",
			"bBbbBBbbBBbbb.",
			"DBBDBBBBDBDBDD",
		],
		{ palettes: PALETTES },
	),
	back: Bitmap.parse(
		[
			".b..........b.",
			".bb...bb...bB.",
			"..b...bb...b..",
			"..bB.bbbB.bB..",
			"b..b.bbbB.b..b",
			"bb.bBbbBBbB.bB",
			"bBbbBBbbBBbbBB",
			"DBBDBBBBDBBBDD",
		],
		{ palettes: PALETTES },
	),
};

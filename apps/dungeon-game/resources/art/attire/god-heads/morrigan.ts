/**
 * What the set of Morrigan puts on the head, as the character wears it. From behind it is the front without its
 * gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { PALETTES } from "../god-palettes/morrigan";
import { mirrored } from "../mirrored";

/** What the set of Morrigan puts on the head. */
export const MORRIGAN_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { r: "s", R: "S" },
	front: mirrored(
		Bitmap.parse(
			[
				"l........",
				"lf.......",
				".lf..l...",
				"l.fF.lf..",
				"lf.fF.fF.",
				".lf.ff.fr",
				"..lffFfFr",
				"..ssssssR",
				"..SSSSSSS",
			],
			{ palettes: PALETTES },
		),
		{ l: "f", f: "F", s: "S" },
	),
	side: Bitmap.parse(
		[
			"l.................",
			"lf...l............",
			".lf..lf...l.......",
			"l.lf..lf..lf......",
			"lf.lf..lf..lf.....",
			".lf.lff.lff.lff...",
			"..lfFlfFFlfFFlfrr.",
			"..sssssssssssssrR.",
			"..SSSSSSSSSSSSSS..",
		],
		{ palettes: PALETTES },
	),
};

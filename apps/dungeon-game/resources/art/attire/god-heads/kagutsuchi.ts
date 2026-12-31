/**
 * What the set of Kagutsuchi puts on the head, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { PALETTES } from "../god-palettes/kagutsuchi";

/** What the set of Kagutsuchi puts on the head. */
export const KAGUTSUCHI_HEAD: CrownShape = {
	colors: PALETTES.default,
	front: Bitmap.parse(
		[
			".......y......",
			"...e..ye...e..",
			"..ye..eye.ey..",
			"k.eE.eyeE.Ee.K",
			"kkeEkeyyEkeEkK",
			"kekkekeEkkekKK",
			"KkekKkekKkEKkK",
			"KKKKKKKKKKKKKK",
		],
		{ palettes: PALETTES },
	),
};

/**
 * The icon of the mantle of Arachne, in the tones the character wears it in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { wornColors } from "../colors";

/** The colors of the icon. */
const PALETTES = { default: { ...wornColors("mantle") } };

/** The color each key of its rows stands for. */
const KEYS = { o: "edge", n: "light", m: "middle", M: "dark", q: "band" } as const;

/** A round mantle with threads that cross, open at the neck. */
export const MANTLE_ICON = Bitmap.parse(
	[
		"......oooo......",
		"....oonnmmoo....",
		"...onmqqqqmMo...",
		"..onnmoqqomMMo..",
		".onnMnmoomnMmMo.",
		".onMnnMnnMnnMmo.",
		"onMnnMnnnnMnnMmo",
		"oMnnMnnMMnnMnnMo",
		"onnMnnMnnMnnMnmo",
		"onMnnMnnnnMnnMmo",
		"oMnnMnnMMnnMnnMo",
		"onnMnnMnnMnnMnmo",
		".oMnnMnnnnMnnMo.",
		"..oonnMnnMnnoo..",
		"....oomMMmoo....",
		"......oooo......",
	],
	{ palettes: PALETTES, keys: KEYS },
);

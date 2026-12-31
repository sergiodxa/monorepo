/**
 * The icon of the horns of the Minotaur, in the tones the character wears them in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IVORY, wornColors } from "../colors";

/** The colors of the icon. */
const PALETTES = {
	default: { ...wornColors("asterion"), ivory: IVORY["N"]!, "dark ivory": IVORY["I"]! },
};

/** The color each key of its rows stands for. */
const KEYS = {
	o: "edge",
	n: "light",
	m: "middle",
	M: "dark",
	q: "band",
	N: "ivory",
	I: "dark ivory",
} as const;

/** A band with two horns of ivory. */
export const ASTERION_ICON = Bitmap.parse(
	[
		"................",
		".oo..........oo.",
		"oNo..........oNo",
		"oNNo........oNNo",
		"oNNo........oNNo",
		"oINNo......oNNIo",
		"oINNNo....oNNNIo",
		".oINNNo..oNNNIo.",
		".ooIINnoonNIIoo.",
		"onoooInmmMIoooMo",
		"onnmmonqqMommMMo",
		".onmmonqqMommMo.",
		"..oonmommMomMo..",
		"....oooMMooo....",
		".......oo.......",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
);

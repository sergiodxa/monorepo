/**
 * The band of the Minotaur with its horns to the sides, from every side, as it goes over any hairstyle. The
 * character is put together from rows, so its keys are those of the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { IVORY, TROPHY_TONES } from "./colors";

/** The tones of the band. */
const [LIGHT, MIDDLE, DARK] = TROPHY_TONES.asterion;

/** The colors of the horns and the band. The edge and the shadow take theirs from whoever wears it. */
const PALETTES = {
	default: {
		edge: "#28222c",
		ivory: IVORY["N"]!,
		"dark ivory": IVORY["I"]!,
		light: LIGHT,
		middle: MIDDLE,
		dark: DARK,
		shadow: "#28222c",
	},
};

/** The key of each color in the rows of the character. */
export const KEYS = {
	o: "edge",
	N: "ivory",
	I: "dark ivory",
	n: "light",
	m: "middle",
	M: "dark",
	H: "shadow",
} as const;

/** The horns, with a frame for each side. */
export const HORNS = new Sprite({
	frames: {
		down: Bitmap.parse(
			[
				"oo............oo",
				"oNo..........oNo",
				"oNo..........oNo",
				"oNNo........oNNo",
				"oINNo......oNNIo",
				".oIINo.oo.oNIIo.",
				"..oIIoonmooIIo..",
				"onnnnnonmommmmMo",
				".HHHHHHoMoHHHHH.",
				"........o.......",
			],
			{ palettes: PALETTES, keys: KEYS },
		),
		side: Bitmap.parse(
			[
				".............oo.",
				".............oNo",
				".............oNo",
				"............oNNo",
				"..........ooNNo.",
				".........oNNIIo.",
				"........oIIIoo..",
				"onnnnmmmmoommmo.",
				".HHHHHHHHHHHoMo.",
				".............o..",
			],
			{ palettes: PALETTES, keys: KEYS },
		),
		up: Bitmap.parse(
			[
				"oo............oo",
				"oNo..........oNo",
				"oNo..........oNo",
				"oNNo........oNNo",
				"oINNo......oNNIo",
				".oIINo....oNIIo.",
				"..oIIo....oIIo..",
				"onnnnmmmmmmMMMMo",
				".HHHHHHHHHHHHHH.",
				"................",
			],
			{ palettes: PALETTES, keys: KEYS },
		),
	},
});

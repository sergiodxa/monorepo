/**
 * The icon of the scale of Fafnir, which hangs from the neck.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { IVORY } from "../colors";

/** The colors of the icon. */
const PALETTES = {
	default: {
		edge: EDGE,
		ivory: IVORY["N"]!,
		"dark ivory": IVORY["I"]!,
		shine: "#fff8e0",
		gold: "#ffd850",
		"dark gold": "#d8942c",
		"deep gold": "#84481c",
		gem: "#50f0d0",
	},
};

/** The color each key of its rows stands for. */
const KEYS = {
	N: "ivory",
	I: "dark ivory",
	o: "edge",
	w: "shine",
	n: "gold",
	m: "dark gold",
	M: "deep gold",
	q: "gem",
} as const;

/** A scale of gold with a gem, between two horns. */
export const SCALE_ICON = Bitmap.parse(
	[
		"..oo........oo..",
		".oNo........oNo.",
		".oIo........oIo.",
		"..oNo......oNo..",
		"...oIo....oIo...",
		"....oNooooNo....",
		"...oonnnnmmoo...",
		"..onnnwnmmmmMo..",
		"..onnwnmmmmMMo..",
		"..onnnmmmmmMMo..",
		"..onnmmqqmmMMo..",
		"...onmmqqmMMo...",
		"...onmmmmmMMo...",
		"....onmmmMMo....",
		".....oomMoo.....",
		".......oo.......",
	],
	{ palettes: PALETTES, keys: KEYS },
);

/**
 * The jewel of the set of Tiamat: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { amulet } from "./mounting";

/** The Tablet of Destinies: blue clay written all over, between two fins of the blue head. */
export const TIAMAT_JEWEL = amulet(
	[
		"..LLLLLLLl..",
		"t.LwLLwLLl.t",
		"tTLLwLLwLlTt",
		".TLwLwLLLlT.",
		"..LLLwLwLl..",
		"..LwLLLLwl..",
		"..llllllll..",
		"....tTTt....",
	],
	{
		metal: ["#ffe48c", "#e0a83c", "#94602c"],
		colors: {
			clay: "#4c84e0",
			"dark clay": "#223c98",
			writing: "#dcf8f0",
			fin: "#6ce8dc",
			"dark fin": "#2c9890",
		},
		keys: { L: "clay", l: "dark clay", w: "writing", t: "fin", T: "dark fin" },
	},
);

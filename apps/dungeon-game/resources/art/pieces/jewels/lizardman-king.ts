/**
 * The jewel of the set of the lizardman king: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LEATHER } from "./metals";
import { amulet } from "./mounting";

/** A shell of green plates with their seams, on a cord. */
export const LIZARDMAN_KING_JEWEL = amulet(
	["..kkkk..", ".kgKKgk.", "kggKKGGk", "kKKggKKk", "kKKgGKKk", "kGGKKGDk", ".kGKKDk.", "..kkkk.."],
	{
		metal: LEATHER,
		colors: {
			rim: "#c8a058",
			seam: "#6c4424",
			plate: "#a8e078",
			"dark plate": "#589850",
			"deep plate": "#305c38",
		},
		keys: { k: "rim", K: "seam", g: "plate", G: "dark plate", D: "deep plate" },
	},
);

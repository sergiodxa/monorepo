/**
 * The jewel of the set of Thor: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LEATHER } from "./metals";
import { amulet } from "./mounting";

/** The head of a goat with its horns, on a cord of leather. */
export const THOR_JEWEL = amulet(
	["h......h", "hH....Hh", ".hH..Hh.", ".wwwwww.", "wwkwwkww", ".wwwwww.", "..wWWw..", "..w..w.."],
	{
		metal: LEATHER,
		colors: {
			horn: "#e8b850",
			"dark horn": "#986428",
			goat: "#f8ece0",
			"dark goat": "#c8a898",
			eye: "#403040",
		},
		keys: { h: "horn", H: "dark horn", w: "goat", W: "dark goat", k: "eye" },
	},
);

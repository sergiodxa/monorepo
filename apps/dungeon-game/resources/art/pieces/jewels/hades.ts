/**
 * The jewel of the set of Hades: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DARK } from "./metals";
import { amulet } from "./mounting";

/** A pomegranate open to its seeds, on a dark cord. */
export const HADES_JEWEL = amulet(
	["...y.y..", "...yyy..", "..rRRr..", ".rrgsRR.", "rrsgrsRR", "rrgsgrRR", ".rrsrRR.", "..RRRR.."],
	{
		metal: DARK,
		colors: {
			crown: "#d0b060",
			pomegranate: "#c83860",
			"dark pomegranate": "#782040",
			seed: "#ff90a8",
			"bright seed": "#ffd0d8",
		},
		keys: { y: "crown", r: "pomegranate", R: "dark pomegranate", s: "seed", g: "bright seed" },
	},
);

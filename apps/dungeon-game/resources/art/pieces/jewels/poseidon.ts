/**
 * The jewel of the set of Poseidon: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILVER } from "./metals";
import { amulet } from "./mounting";

/** A sea horse, on a cord of silver. */
export const POSEIDON_JEWEL = amulet(
	[
		"..tt....",
		".twtT...",
		"tttkT...",
		"..ttTy..",
		"...ttTy.",
		"...ttTy.",
		"..ttT...",
		"..tT.tT.",
		"...ttT..",
	],
	{
		metal: SILVER,
		colors: {
			sea: "#50d0d0",
			"dark sea": "#2080a0",
			foam: "#c8fff8",
			eye: "#1c3c60",
			fin: "#ffc0a0",
		},
		keys: { t: "sea", T: "dark sea", w: "foam", k: "eye", y: "fin" },
	},
);

/**
 * The jewel of the set of Odin: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILVER } from "./metals";
import { amulet } from "./mounting";

/** An open eye, on a cord of silver. */
export const ODIN_JEWEL = amulet(
	["........", "..nnnn..", ".nwwwwB.", "nwwccwwB", "wwckkcww", ".wwccww.", "..BBBB..", "...BB..."],
	{
		metal: SILVER,
		colors: {
			lid: "#8ca8dc",
			"dark lid": "#445c90",
			white: "#ffffff",
			iris: "#50c0e8",
			pupil: "#1c2444",
		},
		keys: { n: "lid", B: "dark lid", w: "white", c: "iris", k: "pupil" },
	},
);

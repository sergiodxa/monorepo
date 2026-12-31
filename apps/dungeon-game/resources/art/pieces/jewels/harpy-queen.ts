/**
 * The jewel of the set of the harpy queen: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GOLD } from "./metals";
import { amulet } from "./mounting";

/** Violet feathers around a garnet, on a cord of gold. */
export const HARPY_QUEEN_JEWEL = amulet(
	["...vv...", "..vvVV..", ".vvyyVV.", ".vyyyyV.", "vvYrrYVW", "vvrrrrVW", ".vVyyVW.", "..VyYW.."],
	{
		metal: GOLD,
		colors: {
			feather: "#ecc8ff",
			"dark feather": "#a868e0",
			"deep feather": "#5c3098",
			gold: "#ffe070",
			"dark gold": "#c08028",
			garnet: "#8c2040",
		},
		keys: {
			v: "feather",
			V: "dark feather",
			W: "deep feather",
			y: "gold",
			Y: "dark gold",
			r: "garnet",
		},
	},
);

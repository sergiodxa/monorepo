/**
 * The jewel of the set of the wasp queen: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { amulet } from "./mounting";

/** A honeycomb that drips, on a cord of the color of its honey. */
export const WASP_QUEEN_JEWEL = amulet(
	[
		"..yyyy..",
		".yhaahA.",
		"yahaahaA",
		"yaahhaaA",
		"yahaahaA",
		".ahaahA.",
		"..awAA..",
		"...wa...",
		"....a...",
	],
	{
		metal: ["#c89060", "#f8b030", "#b06818"],
		colors: { "light honey": "#fff088", cell: "#7c4418", shine: "#fffce0" },
		keys: { y: "light honey", h: "cell", w: "shine", a: "metal", A: "dark metal" },
	},
);

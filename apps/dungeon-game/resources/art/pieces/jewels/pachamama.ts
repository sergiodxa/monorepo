/**
 * The jewel of the set of Pachamama: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LEATHER } from "./metals";
import { amulet } from "./mounting";

/** An ear of corn in its husk, on a cord of leather. */
export const PACHAMAMA_JEWEL = amulet(
	["...yy...", "..yYyq..", ".gyqyYg.", ".gYyYqg.", "ggyYyygG", "gGqyYyGG", ".gGyyGG.", "..gGGG.."],
	{
		metal: LEATHER,
		colors: {
			corn: "#ffe060",
			"dark corn": "#e8a030",
			"red corn": "#c85068",
			husk: "#80c858",
			"dark husk": "#388048",
		},
		keys: { y: "corn", Y: "dark corn", q: "red corn", g: "husk", G: "dark husk" },
	},
);

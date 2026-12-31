/**
 * The jewel of the set of the goblin king: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BRONZE } from "./metals";
import { ring } from "./mounting";

/** A ring of bronze with two coins and a ruby. */
export const GOBLIN_KING_JEWEL = ring(
	["...yy...", "..yYYy..", ".yyYYyy.", "yYYyyYYr", "yYYyrYYr", ".yyYrYY."],
	{
		metal: BRONZE,
		colors: { gold: "#fff080", "dark gold": "#e0a028", ruby: "#e84860" },
		keys: { y: "gold", Y: "dark gold", r: "ruby" },
	},
);

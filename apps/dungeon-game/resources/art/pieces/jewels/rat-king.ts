/**
 * The jewel of the set of the rat king: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILVER } from "./metals";
import { ring } from "./mounting";

/** A ring of silver with a piece of cheese. */
export const RAT_KING_JEWEL = ring(
	["......yy", "....yyyY", "..yyyhyY", "yyhyyyYY", "YYYYYhYY", "YhYYYYYY"],
	{
		metal: SILVER,
		colors: { cheese: "#fff098", "dark cheese": "#f0b030", hole: "#a86820" },
		keys: { y: "cheese", Y: "dark cheese", h: "hole" },
	},
);

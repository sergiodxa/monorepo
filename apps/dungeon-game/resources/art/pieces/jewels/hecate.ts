/**
 * The jewel of the set of Hecate: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILVER } from "./metals";
import { amulet } from "./mounting";

/** A key with a green stone in its bow, on a cord of silver. */
export const HECATE_JEWEL = amulet(
	[
		"..yyyy..",
		".yy..yY.",
		".y.pp.Y.",
		".yy..yY.",
		"..yyYY..",
		"...yY...",
		"...yyYy.",
		"...yY...",
		"...yyYy.",
	],
	{
		metal: SILVER,
		colors: { silver: "#e8dcff", "dark silver": "#9880d0", stone: "#80ffb0" },
		keys: { y: "silver", Y: "dark silver", p: "stone" },
	},
);

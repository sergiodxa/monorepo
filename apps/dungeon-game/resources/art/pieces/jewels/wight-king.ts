/**
 * The jewel of the set of the wight king: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILVER } from "./metals";
import { amulet } from "./mounting";

/** A star of ice, on a cord of silver. */
export const WIGHT_KING_JEWEL = amulet(
	["...ij...", ".i.ij.J.", "..iijJ..", "iijwwjJJ", "iijwwjJJ", "..jjJJ..", ".j.jJ.J.", "...jJ..."],
	{
		metal: SILVER,
		colors: { frost: "#f4ffff", ice: "#a0e0ff", "dark ice": "#5098e0", shine: "#ffffff" },
		keys: { i: "frost", j: "ice", J: "dark ice", w: "shine" },
	},
);

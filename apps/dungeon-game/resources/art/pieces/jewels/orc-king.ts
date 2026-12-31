/**
 * The jewel of the set of the orc king: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LEATHER } from "./metals";
import { amulet } from "./mounting";

/** A tusk in a cap of iron, on a cord. */
export const ORC_KING_JEWEL = amulet(
	[".mllMMM.", ".MmmMMM.", "..tttT..", "..tttT..", "..ttT...", "...tT...", "...tT...", "....T..."],
	{
		metal: LEATHER,
		colors: {
			"light iron": "#ecf0ff",
			iron: "#9ca4bc",
			"dark iron": "#545870",
			tusk: "#fff4d0",
			"dark tusk": "#c8a070",
		},
		keys: { l: "light iron", m: "iron", M: "dark iron", t: "tusk", T: "dark tusk" },
	},
);

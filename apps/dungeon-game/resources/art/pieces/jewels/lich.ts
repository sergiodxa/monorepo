/**
 * The jewel of the set of the lich: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILVER } from "./metals";
import { amulet } from "./mounting";

/** A skull with green eyes, on a cord of silver. */
export const LICH_JEWEL = amulet(
	["..ssss..", ".ssssSS.", "ssssssSS", "sxxssxxS", "sxxssxxS", ".ssKsSS.", "..sSsS..", "..sSsS.."],
	{
		metal: SILVER,
		colors: { bone: "#fcf4dc", "dark bone": "#b8a888", eye: "#70f060", hollow: "#54485c" },
		keys: { s: "bone", S: "dark bone", x: "eye", K: "hollow" },
	},
);

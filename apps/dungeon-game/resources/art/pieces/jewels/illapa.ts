/**
 * The jewel of the set of Illapa: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GOLD } from "./metals";
import { amulet } from "./mounting";

/** A stone of hail with lightning through it, on a cord of gold. */
export const ILLAPA_JEWEL = amulet(
	["...nn...", "..nwwn..", ".nwwwwB.", "nwwyywwB", "nwyywwnB", ".nyynnB.", "..yyBB..", "..y....."],
	{
		metal: GOLD,
		colors: { ice: "#90d0ff", "dark ice": "#4878d0", hail: "#ffffff", lightning: "#ffd848" },
		keys: { n: "ice", B: "dark ice", w: "hail", y: "lightning" },
	},
);

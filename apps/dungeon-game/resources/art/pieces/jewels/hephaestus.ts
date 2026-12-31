/**
 * The jewel of the set of Hephaestus: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { IRON } from "./metals";
import { ring } from "./mounting";

/** A ring of iron with an anvil over embers. */
export const HEPHAESTUS_JEWEL = ring(
	["........", ".wwwwwww", "mmmmmmmM", "..mmmMM.", "...mM...", "..mmMM..", ".eeeeee."],
	{
		metal: IRON,
		colors: { "light iron": "#e8ecf8", iron: "#94a0b8", "dark iron": "#505c78", ember: "#ff9838" },
		keys: { w: "light iron", m: "iron", M: "dark iron", e: "ember" },
	},
);

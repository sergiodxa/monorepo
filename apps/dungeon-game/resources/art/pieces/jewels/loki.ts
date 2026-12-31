/**
 * The jewel of the set of Loki: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GOLD } from "./metals";
import { ring } from "./mounting";

/** A ring of gold with a mask of two colors that laughs. */
export const LOKI_JEWEL = ring(
	["gggggppp", "gkkggkkp", "gkgggpkp", "ggggpppp", "gwwwwwwp", ".gkkkkp.", "..gggp.."],
	{
		metal: GOLD,
		colors: { green: "#80e078", purple: "#c868d8", hollow: "#30203c", teeth: "#ffffff" },
		keys: { g: "green", p: "purple", k: "hollow", w: "teeth" },
	},
);

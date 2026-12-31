/**
 * The jewel of the set of the imp king: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ring } from "./mounting";

/** A ring of red with smoke over its embers. */
export const IMP_KING_JEWEL = ring(
	["....ss..", "..ssSs..", ".sSs....", ".sSSss..", "..SsSSs.", "..eEEe.."],
	{
		metal: ["#ff9860", "#c03838", "#6c1c38"],
		colors: {
			smoke: "#f0e8f8",
			"dark smoke": "#a898c0",
			ember: "#ffe060",
			"dark ember": "#ff8828",
		},
		keys: { s: "smoke", S: "dark smoke", e: "ember", E: "dark ember" },
	},
);

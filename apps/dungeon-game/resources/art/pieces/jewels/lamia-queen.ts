/**
 * The jewel of the set of the lamia queen: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ring } from "./mounting";

/** A ring that is a coiled snake, with its tongue out. */
export const LAMIA_QUEEN_JEWEL = ring(
	["..ggG...", ".gggrG..", ".ggGGGrr", "..gG....", "..gGG...", "...gGG.."],
	{
		metal: ["#98f0a0", "#38a868", "#186048"],
		colors: { scale: "#98f0a0", "dark scale": "#38a868", tongue: "#ff4058" },
		keys: { g: "scale", G: "dark scale", r: "tongue" },
	},
);

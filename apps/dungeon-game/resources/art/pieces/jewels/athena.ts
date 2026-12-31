/**
 * The jewel of the set of Athena: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BRONZE } from "./metals";
import { amulet } from "./mounting";

/** A branch of olive with its fruit, on a cord of bronze. */
export const ATHENA_JEWEL = amulet(
	["......gG", "..g..gG.", ".gG.gG..", "ggGgg...", "..vvgGG.", ".vwvV.gG", ".vvvV...", "..VV...."],
	{
		metal: BRONZE,
		colors: {
			leaf: "#a8d068",
			"dark leaf": "#547c38",
			olive: "#8c70b0",
			"dark olive": "#503c74",
			shine: "#e0d0ff",
		},
		keys: { g: "leaf", G: "dark leaf", v: "olive", V: "dark olive", w: "shine" },
	},
);

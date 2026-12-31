/**
 * The jewel of the set of Kagutsuchi: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { IRON } from "./metals";
import { amulet } from "./mounting";

/** A flame in a bowl of coal, on a cord of iron. */
export const KAGUTSUCHI_JEWEL = amulet(
	["....e...", "...ee...", ".k.eye..", "kkeyyek.", "kEywyeEK", "kEyyyeEK", ".KEeeEK.", "..KKKK.."],
	{
		metal: IRON,
		colors: {
			coal: "#7c6c74",
			"dark coal": "#3c2e38",
			flame: "#ff8c38",
			"dark flame": "#e03c28",
			"bright flame": "#ffe070",
			spark: "#ffffff",
		},
		keys: { k: "coal", K: "dark coal", e: "flame", E: "dark flame", y: "bright flame", w: "spark" },
	},
);

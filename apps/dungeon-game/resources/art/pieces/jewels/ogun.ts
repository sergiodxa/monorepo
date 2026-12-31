/**
 * The jewel of the set of Ogun: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { IRON } from "./metals";
import { ring } from "./mounting";

/** A ring of iron with a machete among leaves. */
export const OGUN_JEWEL = ring(
	["......mm", ".....mmM", ".g..mmM.", "gGgmmM..", ".gkmM...", ".kkgGg..", "kk..g..."],
	{
		metal: IRON,
		colors: {
			blade: "#d8e4ec",
			"dark blade": "#7c8c98",
			leaf: "#70d870",
			"dark leaf": "#2c8848",
			wood: "#8c5834",
		},
		keys: { m: "blade", M: "dark blade", g: "leaf", G: "dark leaf", k: "wood" },
	},
);

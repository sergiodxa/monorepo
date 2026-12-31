/**
 * The jewel of the set of Amaterasu: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GOLD } from "./metals";
import { amulet } from "./mounting";

/** A red sun with its rays, on a cord of gold. */
export const AMATERASU_JEWEL = amulet(
	["y..yy..y", ".y.yy.y.", "..rrrr..", "yrrwrrRy", "yrrrrRRy", "..rRRR..", ".y.yy.y.", "y..yy..y"],
	{
		metal: GOLD,
		colors: { ray: "#ffd048", sun: "#ff6c50", "dark sun": "#c83048", shine: "#ffe8c0" },
		keys: { y: "ray", r: "sun", R: "dark sun", w: "shine" },
	},
);

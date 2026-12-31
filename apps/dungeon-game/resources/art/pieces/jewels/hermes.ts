/**
 * The jewel of the set of Hermes: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GOLD } from "./metals";
import { amulet } from "./mounting";

/** A tortoise seen from above, on a cord of gold. */
export const HERMES_JEWEL = amulet(
	["...gg...", ".lgGGgl.", ".gGggGg.", "gGgGGgGg", "gGgGGgGg", ".gGggGg.", ".lgGGgl.", "...ll..."],
	{
		metal: GOLD,
		colors: { shell: "#58c4a0", "dark shell": "#288068", skin: "#c8e878" },
		keys: { g: "shell", G: "dark shell", l: "skin" },
	},
);

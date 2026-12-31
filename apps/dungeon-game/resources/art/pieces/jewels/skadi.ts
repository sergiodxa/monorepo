/**
 * The jewel of the set of Skadi: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILVER } from "./metals";
import { amulet } from "./mounting";

/** A flake of snow, on a cord of silver. */
export const SKADI_JEWEL = amulet(
	["...ww...", ".w.ww.w.", "..wcwC..", "wwcwwcww", "wwcwwcww", "..wcwC..", ".w.ww.w.", "...ww..."],
	{
		metal: SILVER,
		colors: { snow: "#ffffff", ice: "#80d0ff", "dark ice": "#4c90d8" },
		keys: { w: "snow", c: "ice", C: "dark ice" },
	},
);

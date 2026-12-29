/**
 * The color of each stratum in the wiki, which its page and those of its enemies take, so a reader knows
 * where an enemy lives before reading a word.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StratumId } from "~/app/services/game/world/types";

/** A color for each stratum. */
export const PLACE_COLORS: Readonly<Record<StratumId, string>> = {
	caves: "#e9b44c",
	forest: "#8fbf6a",
	ruins: "#62b6c4",
	forge: "#ea8350",
	frozen: "#a3b9ea",
};

/** The color of the Abyss, which has no rule of its own to take one from. */
export const ABYSS_COLOR = "#a884e0";

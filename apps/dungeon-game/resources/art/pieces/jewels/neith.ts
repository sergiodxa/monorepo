/**
 * The jewel of the set of Neith: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GOLD } from "./metals";
import { amulet } from "./mounting";

/** A shuttle wound in ivory over green, on a cord of gold. */
export const NEITH_JEWEL = amulet(
	["...ww...", "..wggw..", ".wgwwgW.", "wwggggWW", "wwgwwgWW", ".wggggW.", "..WggW..", "...WW..."],
	{
		metal: GOLD,
		colors: { thread: "#fff4dc", "dark thread": "#c8a884", gap: "#38a080" },
		keys: { w: "thread", W: "dark thread", g: "gap" },
	},
);

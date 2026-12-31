/**
 * The jewel of the set of the triton king: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GOLD } from "./metals";
import { ring } from "./mounting";

/** A ring of gold with a shell. */
export const TRITON_KING_JEWEL = ring(
	["...p....", "..ppP...", ".pPppP..", ".ppPpPQ.", "pPppPrrQ", ".pPPrrQ."],
	{
		metal: GOLD,
		colors: {
			shell: "#fff4e4",
			"dark shell": "#f0b8a0",
			"deep shell": "#a86070",
			coral: "#e85870",
		},
		keys: { p: "shell", P: "dark shell", Q: "deep shell", r: "coral" },
	},
);

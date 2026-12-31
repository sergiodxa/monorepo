/**
 * The jewel of the set of the oni king: an amulet, with something of its own hanging from the cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { amulet } from "./mounting";

/** The head of a club with its studs, on a red cord. */
export const ONI_KING_JEWEL = amulet(
	[".kllkkK.", "klkwkkwK", "kkkkkkkK", "kwkkwkkK", ".kkkkkK.", ".kwkkwK.", "..kkkK..", "..yYYY.."],
	{
		metal: ["#ffa088", "#c84048", "#701c3c"],
		colors: {
			stone: "#787890",
			"light stone": "#b8b8d0",
			"dark stone": "#403c58",
			stud: "#ffffff",
			gold: "#ffe070",
			"dark gold": "#c08028",
		},
		keys: { k: "stone", l: "light stone", K: "dark stone", w: "stud", y: "gold", Y: "dark gold" },
	},
);

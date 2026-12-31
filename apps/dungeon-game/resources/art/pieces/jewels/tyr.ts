/**
 * The jewel of the set of Tyr: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SILVER } from "./metals";
import { ring } from "./mounting";

/** A ring of silver with the scales of justice over two sapphires. */
export const TYR_JEWEL = ring(
	["..yyyy..", ".y.yy.y.", "yyyyyyyy", "n..yy..n", "nnnyynnn", ".BByYBB.", "...YY..."],
	{
		metal: SILVER,
		colors: {
			gold: "#ffe070",
			"dark gold": "#c08830",
			sapphire: "#7cacff",
			"dark sapphire": "#4470c8",
		},
		keys: { y: "gold", Y: "dark gold", n: "sapphire", B: "dark sapphire" },
	},
);

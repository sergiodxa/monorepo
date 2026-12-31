/**
 * A crate full of coal and a barrel full of water, for the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { drawBarrel } from "../../town/props/barrel";
import { drawCrate } from "../../town/props/crate";

/** Coal over a crate, and water in a barrel. */
export const FULL: Family = familyOf(
	{
		crate: drawCrate().each((x, y) => {
			let top = 31 - Math.sin(((x - 3) / 26) * Math.PI) * 5 + grain(x >> 2, 0, 221) * 3;
			if (x < 4 || x > 27 || y < top || y > 39) return null;
			return y < top + 1
				? "0"
				: band(
						grain(x >> 1, y >> 1, 222),
						[
							[0.2, "7"],
							[0.5, "8"],
						],
						"9",
					);
		}),
		barrel: drawBarrel().each((x, y) => {
			if (Math.hypot((x - 15.5) / 11, (y - 33) / 4.5) > 0.75) return null;
			return grain(x >> 1, y, 223) < 0.2 ? "p" : "r";
		}),
	},
	TOWN_PALETTE,
);

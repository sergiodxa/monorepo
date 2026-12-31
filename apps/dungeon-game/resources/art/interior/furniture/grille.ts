/**
 * The bars over the counter of the bank.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** The bars over the bank's counter, one tile wide, with an arch to pass money through. */
export function drawGrille(hasWindow: boolean): Sketch {
	return new Sketch(TILE, TILE).each((x, y) => {
		if (y < 2) return "0";
		if (y < 6) return y === 2 ? "u" : "v";
		if (y === 6) return "0";
		if (hasWindow) {
			let arch = Math.hypot(x - 15.5, Math.min(0, y - 22));
			if (arch < 11) return null;
			if (arch < 12.4) return "v";
		}
		if (x % 8 === 3) return "u";
		return x % 8 === 4 ? "w" : null;
	});
}

/** The bars, closed and with the arch money goes through. */
export const GRILLES: Family = familyOf(
	{ closed: drawGrille(false), open: drawGrille(true) },
	TOWN_PALETTE,
);

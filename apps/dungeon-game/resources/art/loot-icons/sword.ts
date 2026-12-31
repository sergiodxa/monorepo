/**
 * How the swords of the icons are drawn, from the dagger to the heavy one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { slant } from "../icon-lines";

import { blade, grip } from "./strokes";

/** The parts of a sword, by how far along they start and how wide they are to each side. */
interface SwordShape {
	pommel: number;
	guard: number;
	guardWidth: number;
	tip: number;
	width: number;
}

/** Draws a sword. */
export function sword({ guard, guardWidth, pommel, tip, width }: SwordShape): string[] {
	return slant((along, aside) => {
		let off = Math.abs(aside);
		if (along < pommel || along > tip) return null;
		if (along < pommel + 2) return off <= 1 ? "g" : null;
		if (along < guard) return grip(off, along % 4 < 2);
		if (along < guard + 2) {
			if (off <= 1) return "r";
			return off <= guardWidth ? "g" : null;
		}
		return off <= Math.min(width, tip - along) ? blade(aside) : null;
	});
}

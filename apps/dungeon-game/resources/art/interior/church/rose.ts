/**
 * The rose window over the altar, seen from inside.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { band } from "../../sketch";

/** How far a pixel is from the middle of the rose window, and the petal it falls in. */
function petalAt(x: number, y: number): { far: number; petal: number; edge: number } {
	let [across, down] = [x - 63.5, y - 38.5];
	let turn = ((Math.atan2(down, across) / Math.PI + 1) * 6 + 0.5) % 12;
	return {
		far: Math.hypot(across, down),
		petal: Math.floor(turn),
		edge: Math.abs((turn % 1) - 0.5),
	};
}

/** The rose window's stone and glass at a pixel, or null past its frame. */
export function roseAt(x: number, y: number): string | null {
	let { edge, far, petal } = petalAt(x, y);
	if (far > 29) return null;
	if (far > 28) return "0";
	if (far > 25) return x + y < 102 ? "R" : "l";
	if (far > 24) return "0";
	if (far < 4) return far < 2.5 ? "g" : "u";
	if (far < 5.5) return "0";
	if (edge > 0.5 - 0.9 / far) return "8";
	let isEven = petal % 2 === 0;
	if (far > 16 && far < 17.2) return "8";
	if (far > 17) return isEven ? band(far, [[20, "α"]], "β") : band(far, [[20, "1"]], "2");
	return isEven ? band(far, [[11, "g"]], "u") : band(far, [[11, "p"]], "q");
}

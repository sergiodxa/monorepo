/**
 * The planks of the ship.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material, Relief } from "../sculpture";

import { grain } from "../../sketch";
import { isCracked, worked } from "../sculpture";

/** What the ship is made of, and what it picked up below. */
export const MATERIALS = {
	wood: ["#1f1614", "#382721", "#543b2e", "#74543e", "#977353", "#c09c74"],
	trim: ["#241a10", "#4c3418", "#7c5622", "#ac8034", "#d6ae54", "#f6e092"],
	dark: ["#07070d", "#0b0b13", "#10101a", "#161622", "#1d1d2b", "#262636"],
	sail: ["#4a4550", "#6e6670", "#938a8c", "#b6aca4", "#d6ccba", "#f2ead2"],
	coral: ["#3c1730", "#6c2444", "#a23a54", "#d45f62", "#f09480", "#fdd0b0"],
} as const satisfies Record<string, Material>;

/** Planks that follow a line, with their joints and their nails. */
export function planked(relief: Relief, every: number, slope: number): Relief {
	return worked(relief, (x, y, light) => {
		let height = y - x * slope;
		let plank = Math.floor(height / every);
		let isJoint = Math.floor(height - plank * every) === 0;
		let isEnd = Math.floor(x + grain(plank, 1, 6) * 60) % 60 === 0;
		return (
			light -
			grain(plank, 2, 6) * 0.16 -
			(isJoint || isEnd ? 0.34 : 0) -
			(isCracked(x, y, 5, 71) ? 0.2 : 0)
		);
	});
}

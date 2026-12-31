/**
 * The foot of a statue, in its sandal. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous, Relief } from "../shading";

import { TILE } from "../../sketch";
import { carve, isCrack, materialOf, round } from "../shading";

import { MARBLE } from "./marble";
import { nail } from "./nail";

/** The toes of the foot, by the middle of each on the floor, half its width and how high it is. */
const TOES = [
	{ x: 58, half: 40, high: 60 },
	{ x: 120, half: 24, high: 50 },
	{ x: 165, half: 22, high: 44 },
	{ x: 206, half: 20, high: 38 },
	{ x: 243, half: 18, high: 32 },
] as const;

/** The strap of the sandal over the toes, by its middle and half its width. */
const STRAP = { from: 24, falls: 0.075, half: 8 } as const;

/** The light of the foot. */
const footAt: Relief = (x, y) => {
	let floor = TILE * 3;
	if (y >= floor - 7) {
		if (x < 8 || x > 272) return null;
		return y === floor - 7 ? 0.7 : 0.36 - (y > floor - 3 ? 0.16 : 0);
	}
	for (let { half, high, x: middle } of TOES) {
		let across = (x - middle) / half;
		let up = (floor - 7 - y) / high;
		if (Math.abs(across) >= 1 || up > Math.sqrt(1 - across * across * 0.72)) continue;
		let plate = nail(across * 1.25, up * 0.95 - 0.02);
		if (plate !== null) return plate;
		return (
			round(across, 0.8) -
			(up < 0.1 ? 0.2 : 0) +
			(up > 0.75 ? 0.06 : 0) -
			(isCrack(x, y, 9, 71) ? 0.4 : 0)
		);
	}
	let side = (x - 140) / 132;
	if (Math.abs(side) >= 1) return null;
	let top = 6 + Math.max(0, x - 60) * 0.1 + 74 * Math.abs(side) ** 7;
	if (y < top) return null;
	let strap = (y - STRAP.from - x * STRAP.falls) / STRAP.half;
	if (Math.abs(strap) < 1) return Math.abs(strap) > 0.72 ? 0.12 : 0.5 - strap * 0.2;
	return 0.66 - side * side * 0.35 - (y > 46 ? 0.2 : 0) - (isCrack(x, y, 12, 67) ? 0.3 : 0);
};

/** The foot of a statue, in its sandal. */
export const foot: Enormous = { draw: () => carve(9, footAt), palette: materialOf(MARBLE) };

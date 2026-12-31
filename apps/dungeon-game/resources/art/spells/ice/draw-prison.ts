/**
 * The crystals that hold somebody, by the feet of who is inside. Shared by the animations of the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Effect } from "../effect";

import { limb } from "../../creatures/figure";
import { patch } from "../effect";

import { crystal } from "./crystal";

/** The crystals that hold somebody, by the feet of who is inside. */
export function drawPrison(effect: Effect, grown: number, cracks: number): void {
	let grow = (wide: number, tall: number): [number, number] => [
		wide * (0.6 + grown * 0.4),
		tall * grown,
	];
	effect.mark(patch(19, "d", "D"));
	effect.draw(...crystal([-12, -1], ...grow(4.4, 26), -3));
	effect.draw(...crystal([12, -1], ...grow(4.4, 23), 3.4));
	effect.draw(...crystal([0, 3], ...grow(10.5, 41), 0));
	effect.draw(...crystal([-9, 5], ...grow(3.8, 14), -3));
	effect.draw(...crystal([8.6, 5.6], ...grow(3.4, 11), 3));
	let lines: Point[][] = [
		[
			[-2, -30],
			[2, -22],
			[-3, -16],
			[1, -9],
		],
		[
			[2, -22],
			[8, -19],
		],
		[
			[-3, -16],
			[-9, -13],
		],
		[
			[1, -9],
			[6, -4],
		],
		[
			[1, -9],
			[-5, -3],
		],
	];
	effect.mark(...lines.slice(0, cracks).map((joints) => limb(joints, 0.7, 0.4, "o")));
}

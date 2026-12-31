/**
 * The prison closed around whoever is inside, for as long as it lasts. One of the animations of the magic of
 * ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { ICE, animate } from "../effect";

import { drawPrison } from "./draw-prison";
import { flake } from "./flake";
import { PRISON } from "./prison";

/** The prison closed around whoever is inside, for as long as it lasts. */
export const hold = animate(
	{ ...PRISON, frames: 4, rate: 4, loops: true },
	ICE,
	(effect, frame) => {
		drawPrison(effect, 1, 0);
		let glints: Point[] = [
			[-5, -28],
			[3, -12],
			[-12, -16],
			[9, -20],
		];
		effect.mark(...flake(glints[frame]!, 2.4));
	},
);

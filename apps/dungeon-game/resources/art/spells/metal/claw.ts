/**
 * The hook of a chain, which points to the right: open on its way, and shut on whoever it caught. One of the
 * animations of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, curve, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { METAL } from "./colors";

/** The hook of a chain, which points to the right: open on its way, and shut on whoever it caught. */
export function claw(isShut: boolean): Animation {
	return animate(
		{ width: 26, height: 24, anchor: [12, 12], frames: 2, rate: 12, loops: true },
		METAL,
		(effect, frame) => {
			let open = (isShut ? 3.4 : 7.4) + frame * 0.6;
			for (let side of [-1, 1]) {
				effect.draw(
					limb(
						curve([
							[-3, 0],
							[1.5, side * open * 0.95],
							[7, side * open * 0.8],
							[10, side * (open * 0.2 + (isShut ? 0 : 1))],
						]),
						2,
						0.5,
						"smM",
					),
				);
			}
			effect.draw(ball(-3.4, 0, 3.4, 3.4, "smM"));
			effect.mark(ball(-3.6, -0.4, 1.3, 1.3, "r"));
		},
	);
}

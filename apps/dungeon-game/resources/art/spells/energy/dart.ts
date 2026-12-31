/**
 * A small dart of light that flies to the right. One of the animations of the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, curve, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { ENERGY } from "./colors";

/** A small dart of light that flies to the right. */
export const dart = animate(
	{ width: 26, height: 14, anchor: [19, 7], frames: 4, rate: 18, loops: true },
	ENERGY,
	(effect, frame) => {
		let shake = frame % 2 === 0 ? 0.8 : -0.8;
		effect.mark(
			limb(
				curve([
					[1, 0],
					[-7, shake],
					[-17, -shake],
				]),
				3.2,
				0.3,
				"g",
			),
			limb(
				curve([
					[1, 0],
					[-6, shake],
					[-12, -shake],
				]),
				1.8,
				0.3,
				"E",
			),
		);
		effect.draw(ball(1, 0, 3.2, 2.7, "wie"));
		effect.mark(ball(-6 - frame * 2.4, frame % 2 === 0 ? -3.4 : 3.4, 0.8, 0.8, "c"));
	},
);

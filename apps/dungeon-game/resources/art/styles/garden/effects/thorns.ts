/**
 * Thorny canes that spring up from a middle, lower at first and as they go down. One of the effects of the
 * Garden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, flat, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { BRIAR } from "./briar-colors";

/** Thorny canes that spring up from a middle, lower at first and as they go down. */
export const thorns = animate(
	{ width: 28, height: 30, anchor: [14, 24], frames: 3, rate: 1, loops: false },
	BRIAR,
	(effect, frame) => {
		let tall = [7, 14, 18][frame]!;
		effect.mark(ball(0, 1, 9, 2.4, "s"));
		for (let [index, lean] of [-7, 6.4, 0].entries()) {
			let bend = index % 2 === 0 ? -2 : 2;
			let top = tall * (index === 2 ? 1 : 0.82);
			let from = lean * 0.4;
			for (let [share, side] of [
				[0.35, -1],
				[0.55, 1],
				[0.78, -1],
			] as const) {
				let x = from + (lean - from) * share + bend * Math.sin(share * Math.PI);
				let y = -top * share;
				effect.draw(
					flat(
						[
							[x, y - 1.6],
							[x + side * 4.2, y - 2.2],
							[x, y + 1.6],
						],
						"t",
					),
				);
			}
			effect.draw(
				limb(
					[
						[from, 0.6],
						[from + (lean - from) * 0.5 + bend, -top * 0.5],
						[lean, -top],
					],
					2,
					0.9,
					"abc",
				),
			);
		}
	},
);

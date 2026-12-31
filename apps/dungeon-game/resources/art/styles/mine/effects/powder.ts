/**
 * The charge in the air or on the floor, by its middle, with the spark that eats its fuse. One of the effects
 * of the Mine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball, limb } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

/** The colors of a charge: its paper, its fuse and its spark. */
const POWDER: Palette = {
	o: "#2a1018",
	a: "#f08060",
	b: "#c03c38",
	c: "#7c2030",
	y: "#f0d8a0",
	w: "#ffffff",
	f: "#ffe070",
	r: "#ff8030",
};

/** The charge in the air or on the floor, by its middle, with the spark that eats its fuse. */
export const powder = animate(
	{ width: 22, height: 24, anchor: [11, 16], frames: 4, rate: 12, loops: true },
	POWDER,
	(effect, frame) => {
		for (let x of [-3, 3, 0])
			effect.draw(
				limb(
					[
						[x, 2],
						[x, -5 - (x === 0 ? 1 : 0)],
					],
					2,
					2,
					"abc",
				),
			);
		effect.mark(
			limb(
				[
					[-5, -1.4],
					[5, -1.4],
				],
				0.9,
				0.9,
				"y",
			),
		);
		effect.mark(
			limb(
				[
					[0, -7.6],
					[1.6, -10],
					[3.4, -10.4],
				],
				0.6,
				0.6,
				"y",
			),
		);
		let lit = 1.6 + (frame % 2) * 0.9;
		effect.mark(
			ball(4, -11, lit + 1, lit + 1, "r"),
			ball(4, -11, lit, lit, "f"),
			ball(4, -11, 0.9, 0.9, "w"),
		);
		for (let spark = 0; spark < 3; spark++) {
			let [x, y] = [scatter(spark, frame) * 9 - 1, -15 + scatter(spark, frame + 9) * 6];
			effect.mark(ball(x, y, 0.55, 0.55, spark === 0 ? "w" : "f"));
		}
	},
);

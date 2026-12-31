/**
 * A column of fire that shoots up from the floor, stands and thins out. One of the effects of the Gate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, limb } from "../../../creatures/figure";
import { animate, around, flame, scatter } from "../../../spells/effect";

import { HELL } from "./colors";

/** A column of fire that shoots up from the floor, stands and thins out. */
export const column = animate(
	{ width: 60, height: 96, anchor: [30, 82], frames: 7, rate: 12, loops: false },
	HELL,
	(effect, frame) => {
		let wide = [9, 13, 14, 13, 11, 7, 3][frame]!;
		let tall = [30, 62, 72, 74, 70, 60, 40][frame]!;
		effect.draw(ball(0, 0, wide + 6, 6, "rRk"));
		let sway = (y: number) => Math.sin(y * 0.11 + frame * 1.7) * 2.4;
		let line = [0, 0.33, 0.66, 1].map((share) => [sway(share * tall), -share * tall] as const);
		effect.draw(limb(line, wide, wide * 0.45, "R"));
		effect.mark(
			limb(line, wide * 0.78, wide * 0.3, "r"),
			limb(line.slice(0, 3), wide * 0.5, wide * 0.24, "y"),
			limb(line.slice(0, 3), wide * 0.24, wide * 0.1, "w"),
		);
		for (let index = 0; index < 6; index++) {
			let [x, y] = around(index / 6 + frame * 0.05, wide + 5, 0.4);
			effect.draw(...flame([x, y], 3 + (wide / 14) * 2, 0, ["R", "r", "y", "w"]));
		}
		for (let spark = 0; spark < 6; spark++) {
			let up = ((scatter(spark, 51) + frame * 0.16) % 1) * tall;
			let side = spark % 2 === 0 ? 1 : -1;
			effect.draw(ball(side * (wide + 3 + scatter(spark, 52) * 5), -up, 1.4, 1.6, "y"));
		}
	},
);

/**
 * The terror: a face that swells over the place as its wave opens, and goes out. One of the animations of the
 * magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, around, ring } from "../effect";

import { WAR } from "./colors";
import { scraps } from "./scraps";

/** A face of dread: a brow that frowns, two eyes and a mouth that opens, at a size. */
function dread([x, y]: Point, size: number, open: number): { face: Shape[]; marks: Shape[] } {
	let at = (across: number, down: number): Point => [x + across * size, y + down * size];
	let horn = (side: number): Shape =>
		flat([at(side * 5, -9), at(side * 14, -20), at(side * 11.5, -5)], "R");
	let eye = (side: number): Shape =>
		flat([at(side * 2.4, -1.4), at(side * 9, -5.4), at(side * 8, 0.8), at(side * 4, 1.6)], "y");
	let jaw = 8 + open * 7;
	return {
		face: [
			horn(-1),
			horn(1),
			ball(x, y - 2 * size, 13 * size, 11 * size, "rRR"),
			flat([at(-10, 4), at(10, 4), at(6, jaw + 5), at(0, jaw + 8), at(-6, jaw + 5)], "R"),
		],
		marks: [
			eye(-1),
			eye(1),
			ball(x - 5.8 * size, y - 1.4 * size, 1.2 * size, 1.4 * size, "K"),
			ball(x + 5.8 * size, y - 1.4 * size, 1.2 * size, 1.4 * size, "K"),
			flat([at(-7, 6), at(7, 6), at(4.6, jaw + 2.6), at(0, jaw + 4.6), at(-4.6, jaw + 2.6)], "K"),
			...[-4.4, 0, 4.4].map((tooth) =>
				flat([at(tooth - 1.7, 6), at(tooth + 1.7, 6), at(tooth, 9.2)], "s"),
			),
		],
	};
}

/** The terror: a face that swells over the place as its wave opens, and goes out. */
export const looming = animate(
	{ width: 116, height: 112, anchor: [58, 60], frames: 10, rate: 14, loops: false },
	WAR,
	(effect, frame) => {
		let share = (frame + 1) / 10;
		let far = 50 * Math.min(1, 0.3 + share * 1.1);
		effect.mark(ball(0, 0, far, far * 0.94, share > 0.75 ? "D" : "d"));
		effect.mark(ring(far, 2.8 - share * 1.4, share > 0.7 ? "g" : "r", 0.94, 14, share * 0.12));
		for (let index = 0; index < 12; index++) {
			let [x, y] = around((index + 0.5) / 12, far - 7, 0.94);
			let out = around((index + 0.5) / 12, far - 16, 0.94);
			effect.mark(limb([[x, y], out], 1.9 * (1.1 - share), 0.3, "G"));
		}
		if (share > 0.86) {
			effect.mark(...scraps(14, 30, share, 99));
			return;
		}
		let grown = 0.55 + Math.min(1, share * 1.9) * 0.75;
		let { face, marks } = dread([0, -8 - share * 8], grown, Math.min(1, share * 2.2));
		if (share > 0.7) effect.mark(...face);
		else effect.draw(...face);
		effect.mark(...marks);
	},
);

/**
 * A column of water that leaves the floor, opens at its top and falls apart, with the ring it soaks. One of
 * the animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { WATER, animate, around, ring, scatter } from "../effect";
import { drop } from "../marks/drop";

import { DEEP } from "./deep";

/** One of the strands of a column of water, from the floor to where its top opens. */
function strand(foot: number, top: Point, wide: number): Shape {
	return limb([[foot, 2], [foot * 0.7 + top[0] * 0.2, top[1] * 0.45], top], wide, wide * 0.8, DEEP);
}

/** A column of water that leaves the floor, opens at its top and falls apart, with the ring it soaks. */
export function column(radius: number): Animation {
	let [width, height] = [radius * 2 + 12, Math.ceil(radius * 0.8 + 74)];
	let anchor = [width / 2, 72] as const;
	return animate(
		{ width, height, anchor, frames: 9, rate: 15, loops: false },
		WATER,
		(effect, frame) => {
			let share = frame / 8;
			let tall = [30, 52, 58, 56, 52, 40, 24, 8, 0][frame]!;
			let wide = radius * [0.24, 0.3, 0.32, 0.31, 0.28, 0.24, 0.18, 0.1, 0][frame]!;
			effect.mark(
				ball(
					0,
					0,
					radius * Math.min(1, 0.55 + share),
					radius * 0.66 * Math.min(1, 0.55 + share),
					"d",
				),
				ring(radius * Math.min(1, 0.5 + share * 0.9), 2.6, share > 0.6 ? "g" : "h", 0.66),
			);
			if (tall > 0) {
				let sway = (index: number): number => Math.sin(frame * 1.7 + index * 2.1) * 1.4;
				effect.draw(
					strand(-wide * 0.8, [-wide * 0.9 + sway(0), -tall * 0.86], wide * 0.5),
					strand(wide * 0.8, [wide * 0.9 + sway(1), -tall * 0.82], wide * 0.5),
					strand(0, [sway(2), -tall], wide * 0.74),
				);
				let crown = Math.min(1, frame / 2) * wide;
				if (tall > 20) {
					effect.draw(
						...[-1.35, -0.7, 0, 0.7, 1.35].map((side, index) =>
							ball(
								side * crown + sway(index),
								-tall + Math.abs(side) * crown * 0.42 + frame * 0.6,
								wide * 0.52,
								wide * 0.44,
								"wij",
							),
						),
					);
				}
				effect.mark(
					limb(
						[
							[-wide * 0.32, -2],
							[-wide * 0.3 + sway(3) * 0.4, -tall * 0.8],
						],
						0.9,
						0.7,
						"w",
					),
					limb(
						[
							[wide * 0.4, -tall * 0.14],
							[wide * 0.36 + sway(4) * 0.4, -tall * 0.6],
						],
						0.7,
						0.5,
						"i",
					),
				);
			}
			if (share < 0.8) {
				let foam = radius * 0.2 * (1.2 - share);
				effect.draw(
					...Array.from({ length: 8 }, (_, index) => {
						let [x, y] = around((index + 0.5) / 8, radius * (0.36 + share * 0.4), 0.5);
						return ball(
							x,
							y - foam * 0.4,
							foam * (0.8 + scatter(index, 63) * 0.5),
							foam * 0.8,
							"wij",
						);
					}).sort((one, other) => (one.box?.top ?? 0) - (other.box?.top ?? 0)),
				);
			}
			for (let index = 0; index < 12; index++) {
				let [out] = around(
					index * 0.382,
					radius * (0.3 + share * 0.7) * (0.5 + scatter(index, 64) * 0.5),
				);
				let fall = share * share * 60 * (0.6 + scatter(index, 65) * 0.7);
				let y = -46 * (0.5 + scatter(index, 66) * 0.6) + fall;
				if (y < radius * 0.4 && frame > 0) effect.draw(...drop([out, y], 1.5 + scatter(index, 67)));
			}
		},
	);
}

/**
 * What shows on a figure how it is: on fire, poisoned, slowed, soaked or stunned. Each mark leaves the figure in
 * sight and comes in the width of a person and in the one of a boss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, FIRE, flame, ICE, LIGHTNING, scatter, splinter, WATER } from "./effect";

/** The states a mark shows. */
export type StateMark = "burning" | "poisoned" | "slowed" | "soaked" | "stunned";

/** A mark on a figure. The anchor of one that goes `over` is the top of the head, and the feet for the rest. */
export interface MarkAnimation extends Animation {
	over: boolean;
}

/** The colors of poison. */
const POISON: Palette = {
	o: "#1c3820",
	w: "#f0ffc0",
	p: "#a8e848",
	P: "#58a838",
	q: "#d088f0",
	Q: "#8848b0",
};

/** A drop of water that falls, by its middle, with the light on its left. */
export function drop([x, y]: Point, size: number): Shape[] {
	return [
		flat(
			[
				[x, y - size * 2.3],
				[x + size, y],
				[x - size, y],
			],
			"j",
		),
		ball(x, y, size, size, "ijJ"),
		ball(x - size * 0.35, y - size * 0.2, size * 0.3, size * 0.3, "w"),
	];
}

/** The marks for a figure of a width: 16 is a person. */
function marksOf(width: number): Readonly<Record<StateMark, MarkAnimation>> {
	let half = width / 2;
	let count = Math.round(width / 5);
	let feet = {
		width: width + 16,
		height: width + 16,
		anchor: [half + 8, width + 10] as const,
		loops: true,
	};
	let head = {
		width: width + 16,
		height: Math.round(width * 0.5) + 12,
		anchor: [half + 8, Math.round(width * 0.5) + 6] as const,
		loops: true,
	};
	return {
		burning: {
			over: false,
			...animate({ ...feet, frames: 4, rate: 9 }, FIRE, (effect, frame) => {
				for (let index = 0; index < count + 1; index++) {
					let x = -half + (index / count) * width;
					let beat = (frame + index * 3) % 4;
					let isEdge = Math.abs(x) > half * 0.7;
					let size = [2, 2.7, 3.3, 2.5][beat]! * (isEdge ? 1.25 : 0.85);
					effect.draw(
						...flame([x, isEdge ? 0 : 2], size, [1, 0, -1, 0][beat]!, ["R", "r", "f", "w"]),
					);
				}
				for (let index = 0; index < count; index++) {
					let up = ((frame / 4 + scatter(index, 1)) % 1) * width;
					effect.mark(
						ball(
							(scatter(index, 2) - 0.5) * width * 1.2,
							-up,
							0.6,
							0.6,
							up > width * 0.6 ? "r" : "f",
						),
					);
				}
			}),
		},
		poisoned: {
			over: false,
			...animate({ ...feet, frames: 6, rate: 7 }, POISON, (effect, frame) => {
				for (let index = 0; index < count + 1; index++) {
					let share = (frame / 6 + index * 0.382) % 1;
					let side = index % 2 === 0 ? -1 : 1;
					let x = side * half * (0.45 + scatter(index, 3) * 0.6);
					let y = -1 - share * width * 1.05;
					let size = 1.3 + Math.sin(share * Math.PI) * 1.2;
					if (share > 0.86) {
						effect.mark(
							...[0, 1, 2, 3].map((turn) =>
								ball(
									x + around(turn / 4 + 0.12, 2.6)[0],
									y + around(turn / 4 + 0.12, 2.6)[1],
									0.5,
									0.5,
									"p",
								),
							),
						);
						continue;
					}
					effect.draw(ball(x, y, size, size, index % 2 === 0 ? "pP" : "qQ"));
					effect.mark(ball(x - size * 0.35, y - size * 0.35, 0.5, 0.5, "w"));
				}
			}),
		},
		slowed: {
			over: false,
			...animate({ ...feet, frames: 4, rate: 4 }, ICE, (effect, frame) => {
				effect.mark(ball(0, 0.5, half + 3, half * 0.36 + 1.4, "g"));
				for (let index = 0; index < count + 2; index++) {
					let x = -half + (index / (count + 1)) * width;
					let isEdge = Math.abs(x) > half * 0.6;
					let lean = (x / half) * 0.07;
					let tall = (isEdge ? 3.6 : 2.3) + scatter(index, 4) * 1.2;
					effect.draw(
						...splinter([x, (isEdge ? -1 : 2) - tall * 0.4], -0.25 + lean, tall, 1.5, "i", "j"),
					);
				}
				let at: Point = [
					[-half * 0.8, -width * 0.7],
					[half * 0.9, -width * 0.45],
					[-half, -width * 0.35],
					[half * 0.7, -width * 0.8],
				][frame]! as [number, number];
				effect.mark(
					limb(
						[
							[at[0] - 1.8, at[1]],
							[at[0] + 1.8, at[1]],
						],
						0.4,
						0.4,
						"w",
					),
					limb(
						[
							[at[0], at[1] - 1.8],
							[at[0], at[1] + 1.8],
						],
						0.4,
						0.4,
						"w",
					),
				);
			}),
		},
		soaked: {
			over: false,
			...animate({ ...feet, frames: 8, rate: 9 }, WATER, (effect, frame) => {
				effect.mark(
					ball(0, 1, half + 2.5, half * 0.34 + 1.4, "G"),
					ball(0, 1, half * 0.9, half * 0.24 + 0.8, "g"),
				);
				for (let index = 0; index < count + 3; index++) {
					let share = (frame / 8 + index * 0.382) % 1;
					let side = index % 2 === 0 ? -1 : 1;
					let x = side * half * (0.35 + scatter(index, 5) * 0.65);
					let top = -width * (0.5 + scatter(index, 6) * 0.55);
					let foot = 1 + scatter(index, 7) * 1.6;
					if (share > 0.8) {
						effect.mark(
							ball(x - 1.8, foot - 1, 0.55, 0.55, "w"),
							ball(x + 1.8, foot - 1, 0.55, 0.55, "w"),
							ball(x, foot, 1.8, 0.55, "h"),
						);
						continue;
					}
					let fallen = (share / 0.8) ** 2;
					effect.draw(...drop([x, top + (foot - top) * fallen], 1.15 + fallen * 0.35));
				}
			}),
		},
		stunned: {
			over: true,
			...animate({ ...head, frames: 6, rate: 10 }, LIGHTNING, (effect, frame) => {
				let stars = [0, 1, 2]
					.map((star) => around((star + frame / 6) / 3, half + 1, 0.34))
					.sort((one, other) => one[1] - other[1]);
				for (let [x, y] of stars) {
					let size = (y < -0.5 ? 1.9 : 3) * (width > 16 ? 1.5 : 1);
					let points = Array.from({ length: 10 }, (_, index) => {
						let [dx, dy] = around(index / 10 - 0.25, index % 2 === 0 ? size : size * 0.48);
						return [x + dx, y + dy] as const;
					});
					effect.draw(flat(points, y < -0.5 ? "Y" : "y"));
					if (y >= -0.5) effect.mark(ball(x - 0.3, y - 0.3, size * 0.32, size * 0.32, "w"));
				}
			}),
		},
	};
}

/** The marks for a person and for most creatures. */
export const STATE_MARKS = marksOf(16);

/** The marks for a boss. */
export const BOSS_MARKS = marksOf(40);

/** What a figure's colors turn into while a state lasts: a flat color laid over it with this strength. */
export const STATE_TINTS: Readonly<Record<StateMark, { color: string; strength: number }>> = {
	burning: { color: "#f47c2c", strength: 0.15 },
	poisoned: { color: "#78c040", strength: 0.21 },
	slowed: { color: "#70ccf4", strength: 0.27 },
	soaked: { color: "#2c7cd8", strength: 0.24 },
	stunned: { color: "#fff078", strength: 0.09 },
};

/** What the colors of a foe turn into while it is made of stone. */
export const STONE_TINT = { color: "#aca8b0", strength: 0.72 } as const;

/** What the colors of a foe turn into for as long as it fights for the character. */
export const RAISED_TINT = { color: "#38d8b0", strength: 0.3 } as const;

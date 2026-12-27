/**
 * The Bronze Hound: lean as a greyhound, with a deep chest, a waist as thin as a wire and a gear where each leg
 * begins. Its tail is a spring, and its jaw a trap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, Figure, flat, limb } from "../../creatures/figure";

/** The gear a leg turns on. */
function drawGear(figure: Figure, [x, y]: Point, size: number): void {
	for (let tooth = 0; tooth < 6; tooth++) {
		let angle = (tooth * Math.PI) / 3 + 0.3;
		figure.draw(ball(x + Math.cos(angle) * size, y + Math.sin(angle) * size, 1.3, 1.3, "e"));
	}
	figure.draw(ball(x, y, size, size, "def"));
	figure.mark(ball(x, y, size * 0.36, size * 0.36, "o"));
}

/** The spring it has for a tail. */
function drawTail(figure: Figure, [x, y]: Point, [toX, toY]: Point): void {
	let turns = Array.from({ length: 7 }, (_, index): Point => {
		let share = index / 6;
		let [dx, dy] = [toX - x, toY - y];
		let off = index % 2 === 0 ? 1.6 : -1.6;
		let long = Math.hypot(dx, dy);
		return [x + dx * share - (dy / long) * off, y + dy * share + (dx / long) * off];
	});
	figure.draw(limb(turns, 0.9, 0.7, "ab"));
}

/** The hound from its side, ready to run to the right. */
function drawSide(
	figure: Figure,
	{ frame, isHurt, isTired, pose, sink, step, thrust }: Moment,
): void {
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	let back = 17 + sink + crouch * 4 - leap * 2;
	let leg = (hip: number, stride: number, isFront: boolean, tones: string): void => {
		let foot = hip + stride * 5 + (isFront ? leap * 10 : -leap * 11);
		let lifted = Math.max(0, stride) * 2 + leap * (isFront ? 8 : 4);
		let knee: Point = isFront
			? [hip + stride * 2 + leap * 6 + 1, back + 10 - leap * 4]
			: [hip - 4 - leap * 4, back + 9 - leap];
		figure.draw(
			limb([[hip, back + 4], knee, [foot, 34 - lifted]], 2, 1.1, tones),
			ball(foot + 1.4, 34.6 - lifted, 2.4, 1.2, "bc"),
		);
	};
	leg(17, -step, false, "gG");
	leg(37, step, true, "gG");
	drawTail(
		figure,
		[12, back],
		[3 - leap, back - 8 + crouch * 12 + leap * 9 + (pose === "idle" ? frame : 0)],
	);
	figure.draw(
		ball(36, back + 2, 7.6, 7, "abc"),
		limb(
			[
				[34, back],
				[25, back - 1.6],
				[15, back + 1],
			],
			4,
			4.4,
			"abc",
		),
		ball(15, back + 2, 5, 5, "abc"),
	);
	for (let plate of [20, 25, 30])
		figure.mark(
			limb(
				[
					[plate, back - 4],
					[plate + 1, back + 1.4],
				],
				0.6,
				0.6,
				"c",
			),
		);
	leg(14, step, false, "abc");
	leg(35, -step, true, "abc");
	drawGear(figure, [14.6, back + 2.4], 3.2);
	drawGear(figure, [35.6, back + 3], 3.4);
	let head: Point = [
		48 - crouch * 4 + leap * 4 - (isHurt ? 4 : 0),
		back - 9 + crouch * 5 + leap * 5 + (isTired ? 9 : 0),
	];
	let [x, y] = head;
	figure.draw(
		limb(
			[
				[39, back - 1],
				[x - 3, y + 1],
			],
			4,
			3,
			"abc",
		),
	);
	figure.draw(
		limb(
			[
				[41 + (x - 48) * 0.4, back - 6 + (y - back + 9) * 0.5],
				[44 + (x - 48) * 0.4, back - 1 + (y - back + 9) * 0.5],
			],
			1.5,
			1.5,
			"de",
		),
	);
	figure.head([x - 3, y + 2], () => {
		let jaw = leap * 4 + crouch * 1.4;
		figure.draw(
			flat(
				[
					[x - 4, y - 1],
					[x - 9 - crouch * 2, y - 6 + crouch * 4 + leap * 2],
					[x + 0.6, y - 4],
				],
				"b",
			),
		);
		if (jaw > 0) {
			figure.draw(
				limb(
					[
						[x - 1, y + 2.4],
						[x + 8, y + 2.4 + jaw],
					],
					1.4,
					1,
					"bc",
				),
			);
			for (let tooth of [3, 5.4, 7.8])
				figure.mark(
					limb(
						[
							[x + tooth, y + 2],
							[x + tooth + 0.2, y + 4],
						],
						0.6,
						0.2,
						"w",
					),
				);
		}
		figure.draw(
			ball(x, y, 4.6, 4, "abc"),
			limb(
				[
					[x + 2, y + 0.4],
					[x + 10, y + 1.4],
				],
				2.6,
				1.6,
				"abc",
			),
		);
		figure.mark(ball(x + 11, y + 0.8, 1, 1, "o"));
		if (isHurt)
			figure.mark(
				limb(
					[
						[x + 0.4, y - 1.6],
						[x + 3, y - 0.4],
					],
					0.6,
					0.6,
					"o",
				),
			);
		else
			figure.mark(
				ball(x + 1.6, y - 1, 1.8, isTired ? 0.8 : 1.5, "o"),
				ball(x + 1.8, y - 1, 1.1, isTired ? 0.5 : 1, "x"),
			);
	});
}

/** The hound from its front or from behind: a narrow body, high on its legs. */
function drawFacing(
	figure: Figure,
	{ frame, isHurt, isTired, pose, sink, step, thrust, view }: Moment,
): void {
	let isUp = view === "up";
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	let y = 21 + sink + crouch * 3 - leap * 2;
	let legs = (apart: number, foot: number, tones: string, isNear: boolean): void => {
		for (let side of [-1, 1]) {
			let lifted = Math.max(0, step * side * (isNear ? 1 : -1)) * 2.4;
			let out = apart + crouch * 2 + leap * (isNear ? 4 : 1);
			figure.draw(
				limb(
					[
						[28 + side * apart * 0.8, y + 4],
						[28 + side * (out + 1), y + 9],
						[28 + side * out, foot - lifted],
					],
					1.9,
					1.2,
					tones,
				),
				ball(28 + side * out, foot + 0.4 - lifted, 2.2, 1.3, "bc"),
			);
		}
	};
	let neck: Point = [28, y - 4];
	let headY = (isUp ? y - 13 + crouch * 5 : y - 8 + crouch * 5 + leap * 6) + (isTired ? 7 : 0);
	let head = (): void => {
		let x = 28;
		figure.draw(limb([neck, [x, headY + 2]], 4, 3.4, "abc"));
		figure.draw(
			limb(
				[
					[x - 4, (neck[1] + headY) / 2 + 2.4],
					[x + 4, (neck[1] + headY) / 2 + 2.4],
				],
				1.3,
				1.3,
				"de",
			),
		);
		figure.head([x, headY + 4], () => {
			for (let side of [-1, 1])
				figure.draw(
					flat(
						[
							[x + side * 1.6, headY - 2],
							[x + side * (7 + crouch * 2.4), headY - 8 + crouch * 5],
							[x + side * 5, headY + 1],
						],
						"b",
					),
				);
			figure.draw(ball(x, headY, 5, 4.4, "abc"));
			if (isUp) return;
			figure.draw(
				limb(
					[
						[x, headY + 1],
						[x, headY + 6],
					],
					3,
					2,
					"abc",
				),
			);
			figure.mark(ball(x, headY + 6.8, 1.3, 1, "o"));
			if (leap > 0)
				figure.mark(
					ball(x, headY + 9.4, 2.4, 1.8, "o"),
					limb(
						[
							[x - 1.6, headY + 8.4],
							[x - 1.5, headY + 10],
						],
						0.5,
						0.3,
						"w",
					),
					limb(
						[
							[x + 1.6, headY + 8.4],
							[x + 1.5, headY + 10],
						],
						0.5,
						0.3,
						"w",
					),
				);
			for (let side of [-1, 1]) {
				if (isHurt)
					figure.mark(
						limb(
							[
								[x + side * 1.6, headY - 0.4],
								[x + side * 4, headY - 1.6],
							],
							0.6,
							0.6,
							"o",
						),
					);
				else
					figure.mark(
						ball(x + side * 2.8, headY - 0.8, 1.7, isTired ? 0.8 : 1.5, "o"),
						ball(x + side * 2.8, headY - 0.8, 1, isTired ? 0.5 : 1, "x"),
					);
			}
		});
	};
	if (isUp) {
		legs(5, 31, "gG", false);
		head();
		figure.draw(ball(28, y, 7.4, 7, "abc"));
		legs(6, 34.6, "abc", true);
		for (let side of [-1, 1]) drawGear(figure, [28 + side * 7.8, y - 1], 2.2);
		for (let down of [-3, 0])
			figure.mark(
				limb(
					[
						[25, y + down],
						[31, y + down],
					],
					0.6,
					0.6,
					"c",
				),
			);
		drawTail(
			figure,
			[29, y + 4],
			[41 + (pose === "idle" ? frame : step * 2), y - 3 + crouch * 8 + leap * 4],
		);
		return;
	}
	drawTail(
		figure,
		[30, y - 3],
		[38 + (pose === "idle" ? frame : step * 2), y - 12 + crouch * 10 + leap * 6],
	);
	legs(5, 32, "gG", false);
	figure.draw(ball(28, y + 1, 7.2, 7.2, "abc"));
	legs(5.2, 34.6, "abc", true);
	for (let side of [-1, 1]) drawGear(figure, [28 + side * 7, y + 1], 2.2);
	head();
}

/** The Bronze Hound. */
export const BRONZE_HOUND: StyleCreature = {
	head: 28,
	drawing: {
		width: 62,
		height: 40,
		feet: [28, 36],
		shadow: 1.3,
		rest: "back",
		draw: (moment) => {
			let figure = new Figure(62, 40);
			if (moment.view === "side") drawSide(figure, moment);
			else drawFacing(figure, moment);
			return figure;
		},
		palettes: coatsOf({
			a: "#ffdc98",
			b: "#cc8c48",
			c: "#7c4c34",
			d: "#8ce0c0",
			e: "#4c9c8c",
			f: "#2c5c60",
			g: "#5c4c50",
			G: "#38303c",
			w: "#ffffff",
			x: "#ff6040",
		}),
	},
};

/**
 * The Bronze Owl: mostly head, with two lamps for eyes that it opens wide to light somebody. Its wings are fans of
 * thin blades, and it flies high with its claws hanging.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb } from "../../creatures/figure";

/** A wing of blades, open as a fan from its shoulder. */
function drawWing(figure: Figure, [x, y]: Point, side: number, beat: number, tones: string): void {
	for (let index of [3, 2, 1, 0]) {
		let angle = ((-20 + index * 30) * Math.PI) / 180 - beat * 0.7;
		let long = 16 - index * 1.6;
		let [out, down] = [Math.cos(angle), Math.sin(angle)];
		let tip: Point = [x + side * out * long, y + down * long];
		let [acrossX, acrossY] = [-side * down * 2.6, out * 2.6];
		figure.draw(
			flat(
				[
					[x, y],
					[x + side * out * long * 0.7 - acrossX, y + down * long * 0.7 - acrossY],
					tip,
					[x + side * out * long * 0.7 + acrossX, y + down * long * 0.7 + acrossY],
				],
				tones[index % 2 === 0 ? 0 : 1]!,
			),
		);
	}
	figure.draw(ball(x + side * 2, y, 3.4, 3.2, "de"));
}

/** A lamp for an eye: closed to a slit, or with its light on. */
function drawLamp(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, thrust }: Moment,
	wide = 1,
): void {
	let lit = thrust !== 0 ? 1 : 0;
	figure.draw(ball(x, y, 3.9 * wide, 3.9, "bc"));
	figure.mark(ball(x, y, 2.9 * wide, 2.9, "o"));
	if (isHurt || isTired)
		figure.mark(
			limb(
				[
					[x - 2 * wide, y],
					[x + 2 * wide, y],
				],
				0.6,
				0.6,
				"x",
			),
		);
	else
		figure.mark(
			ball(x, y, (1.9 + lit * 0.9) * wide, 1.9 + lit * 0.9, "x"),
			ball(x, y, (0.7 + lit) * wide, 0.7 + lit, "w"),
		);
}

/** Draws it in a moment: it beats its fans, holds them high to light, and swings them forward to strike. */
function drawOwl(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(56, 60);
	let beat = choose(
		frame % 2 === 0 ? 0.5 : -0.4,
		[isHurt, 1.3],
		[isTired, -0.9],
		[thrust < 0, 1.3],
		[thrust > 0, 0.2 - thrust * 0.6],
		[pose === "walk", step === 0 ? 0.8 : -0.7],
	);
	let isSide = view === "side";
	let isUp = view === "up";
	let y = 24 + sink + (isTired ? 3 : 0) + Math.max(0, thrust) * 2;
	let x = 28 + (isSide ? Math.max(0, thrust) * 2 - (isHurt ? 2 : 0) : 0);
	if (isSide) {
		drawWing(figure, [x - 1, y - 1], -1, beat + 0.2, "cc");
		figure.draw(
			flat(
				[
					[x - 4, y + 4],
					[x - 15, y + 9],
					[x - 13, y + 12],
					[x - 1, y + 9],
				],
				"c",
			),
		);
	} else {
		figure.draw(
			flat(
				[
					[x - 4, y + 6],
					[x + 4, y + 6],
					[x + 8, y + 15],
					[x + 3, y + 13.6],
					[x, y + 16.4],
					[x - 3, y + 13.6],
					[x - 8, y + 15],
				],
				"c",
			),
		);
		for (let side of [-1, 1]) drawWing(figure, [x + side * 5, y - 1], side, beat, "ab");
	}
	for (let claw of isSide ? [-2, 2] : [-4, 4])
		figure.draw(
			limb(
				[
					[x + claw, y + 8],
					[x + claw - (isSide ? 2 : 0), y + 10.6],
				],
				1.2,
				1,
				"gG",
			),
			ball(x + claw - (isSide ? 2 : 0), y + 11.4, 2.4, 1.5, "de"),
		);
	figure.draw(ball(x, y + 1, isSide ? 7 : 7.6, 8.6, "abc"));
	if (!isUp) {
		let chest = x + (isSide ? 3 : 0);
		for (let [index, down] of [0, 3, 6].entries())
			figure.mark(
				limb(
					[
						[chest - 4 + index, y + down],
						[chest, y + down + 1.6],
						[chest + 4 - index, y + down],
					],
					0.6,
					0.6,
					"c",
				),
			);
	} else
		for (let down of [-1, 3, 6.4])
			figure.mark(
				limb(
					[
						[x - 5, y + down],
						[x, y + down + 1.4],
						[x + 5, y + down],
					],
					0.6,
					0.6,
					"c",
				),
			);
	let headY = y - 10 + (isTired ? 2 : 0) - Math.max(0, -thrust);
	figure.head([x, headY + 5], () => {
		let at = x + (isSide ? 1.6 : 0);
		for (let side of isSide ? [-1, 0.4] : [-1, 1])
			figure.draw(
				flat(
					[
						[at + side * 2, headY - 3],
						[at + side * 9.4 - (isSide ? 2 : 0), headY - 11 + (isHurt ? 4 : 0)],
						[at + side * 7.4, headY + 1],
					],
					"b",
				),
			);
		figure.draw(ball(at, headY, isSide ? 7.4 : 9, 6.8, "abc"));
		if (isUp) {
			figure.mark(
				limb(
					[
						[x, headY - 5],
						[x, headY + 5],
					],
					0.7,
					0.7,
					"c",
				),
			);
			return;
		}
		if (isSide) {
			drawLamp(figure, [at + 3.4, headY - 0.4], moment, 0.8);
			figure.draw(
				flat(
					[
						[at + 6, headY + 0.6],
						[at + 11, headY + 3.6],
						[at + 5.6, headY + 4.4],
					],
					"d",
				),
			);
			return;
		}
		for (let side of [-1, 1]) drawLamp(figure, [x + side * 4.2, headY - 0.4], moment);
		figure.draw(
			flat(
				[
					[x - 2, headY + 1.6],
					[x + 2, headY + 1.6],
					[x, headY + 6.4],
				],
				"d",
			),
		);
	});
	if (isSide) drawWing(figure, [x - 1, y - 1], -1, beat, "ab");
	return figure;
}

/** The Bronze Owl. */
export const BRONZE_OWL: StyleCreature = {
	head: 48,
	drawing: {
		width: 56,
		height: 60,
		feet: [28, 57],
		shadow: 0.8,
		rest: "flat",
		draw: drawOwl,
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
			x: "#ffe068",
		}),
	},
};

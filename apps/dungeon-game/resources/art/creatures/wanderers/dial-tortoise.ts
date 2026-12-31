/**
 * The dial tortoise. Part of those who wander the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, pixels } from "../figure";

import { drawEye } from "./draw-eye";

/** The dial on the shell: its face, the marks of the hours, and the blade that gives the shadow. */
function drawDial(figure: Figure, [x, y]: Point, { frame, isTired, thrust, view }: Moment): void {
	let lit = thrust !== 0 && !isTired;
	figure.draw(ball(x, y + 1.5, 12.5, 5, "K"), ball(x, y, 12.5, 5, "g"));
	figure.mark(ball(x, y, 9.6, 3.4, lit ? "h" : "G"));
	for (let hour of [0, 1, 2, 3, 4, 5, 6, 7]) {
		let angle = (hour / 8) * Math.PI * 2;
		let at: Point = [x + Math.cos(angle) * 11, y + Math.sin(angle) * 4.1];
		figure.mark(pixels(["K"], Math.round(at[0] - 0.5), Math.round(at[1] - 0.5)));
	}
	let turn = thrust * 7 + (frame % 2) - 5;
	figure.mark(
		flat(
			[
				[x - 1, y],
				[x + turn, y + 3.2],
				[x + turn + 2, y + 2.4],
				[x + 1, y],
			],
			"K",
		),
	);
	let blade: Point[] =
		view === "side"
			? [
					[x - 5, y + 1],
					[x + 4, y - 10],
					[x + 4, y + 1],
				]
			: [
					[x - 2, y + 1],
					[x, y - 10],
					[x + 2, y + 1],
				];
	figure.draw(flat(blade, lit ? "d" : "e"));
}

/** The tortoise: a slab of a shell, legs like pillars, and a head that hides before it strikes. */
function drawTortoise(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(64, 48);
	let hides = isHurt ? 1 : Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let isSide = view === "side";
	let isUp = view === "up";
	let x = 32;
	let y = 30 + sink - rush * 2;
	let legs = isSide ? [-12, -7, 8, 13] : [-14, 14];
	for (let [index, at] of legs.entries()) {
		let stride = (index % 2 === 0 ? 1 : -1) * step;
		let lifted = Math.max(0, stride) * 2;
		let foot = x + at + (isSide ? stride * 2 : 0) + Math.sign(at) * rush * 2;
		figure.draw(
			limb(
				[
					[x + at, y + 4],
					[foot, 42 - lifted],
				],
				4,
				3.6,
				"sS",
			),
		);
	}
	let drawHead = (): void => {
		let out = 1 - hides * 0.75;
		let at: Point = isSide
			? [x + 15 + out * 9 + rush * 2, y + 3 + (isTired ? 5 : 0)]
			: [x, y + 5 + out * 6 + rush + (isTired ? 1 : 0)];
		figure.head([isSide ? x + 14 : x, y + 5], () => {
			figure.draw(limb([[isSide ? x + 13 : x, y + 5], at], 4, 4.2, "sS"));
			figure.draw(ball(at[0], at[1], 5.4, 4.6, "sS"));
			if (isSide)
				figure.mark(
					limb(
						[
							[at[0] + 2, at[1] + 2],
							[at[0] + 5, at[1] + 1.6],
						],
						0.5,
						0.5,
						"K",
					),
				);
			let eyes = isSide ? [2] : [-3, 3];
			for (let eye of eyes) drawEye(figure, [at[0] + eye, at[1] - 1], moment);
		});
	};
	if (isUp) {
		figure.head([x, y], () => {
			let top = y - 6 - (1 - hides) * 5;
			figure.draw(
				limb(
					[
						[x + 12, y - 2],
						[x + 16, top],
					],
					3.6,
					3.8,
					"sS",
				),
			);
		});
		figure.draw(
			limb(
				[
					[x, y + 9],
					[x + step, y + 14],
				],
				1.8,
				0.7,
				"sS",
			),
		);
	}
	if (isSide) {
		drawHead();
		figure.draw(
			limb(
				[
					[x - 17, y + 5],
					[x - 23, y + 7 + step],
				],
				2,
				0.7,
				"sS",
			),
		);
	}
	figure.draw(
		ball(x, y + 5, isSide ? 20 : 18, 4.4, "de"),
		ball(x, y - 2, isSide ? 19 : 17, 10, "abc"),
	);
	for (let side of [-1, 0, 1]) {
		let plate = x + side * 10;
		figure.mark(
			limb(
				[
					[plate - 4, y + 3],
					[plate - 3, y - 2],
					[plate + 3, y - 2],
					[plate + 4, y + 3],
				],
				0.6,
				0.6,
				"c",
			),
		);
	}
	drawDial(figure, [x, y - 10 - rush * 2], moment);
	if (!isSide && !isUp) drawHead();
	return figure;
}

/** The dial tortoise. */
export const dialTortoise: CreatureDrawing = {
	width: 64,
	height: 48,
	feet: [32, 44],
	shadow: 1.9,
	rest: "back",
	draw: drawTortoise,
	palettes: coatsOf({
		a: "#b8c890",
		b: "#789068",
		c: "#465c50",
		d: "#ffd868",
		e: "#c08840",
		f: "#785030",
		g: "#e8dcc0",
		G: "#b8a888",
		h: "#fff4b8",
		K: "#4c4048",
		s: "#8c8478",
		S: "#585058",
		x: "#ffb838",
	}),
};

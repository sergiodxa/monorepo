/**
 * The Pufferfish: a small fish with a big tail that swims through the air, until it fills up and is a ball of
 * spines with a face in the middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The size of its picture, the middle of it, and where the floor is. */
const SIZE = { width: 56, height: 56 } as const;
const MIDDLE = 28;
const FLOOR = 46;

/** How far over the floor its middle floats, and how many spines there are around it. */
const FLOATS = 17;
const SPINES = 14;

/** The fins of its tail and its back, which only a side shows whole. */
function drawTail(figure: Figure, y: number, size: number, { frame, view }: Moment): void {
	let beat = frame % 2 === 0 ? 0 : 1.6;
	if (view === "side") {
		let x = MIDDLE - size;
		figure.draw(
			flat(
				[
					[x + 2, y - 2],
					[x - 5, y - 7 + beat],
					[x - 9, y - 8 + beat],
					[x - 6, y],
					[x - 9, y + 7 - beat],
					[x - 5, y + 6 - beat],
					[x + 2, y + 2],
				],
				"d",
			),
			flat(
				[
					[MIDDLE - 4, y - size + 3],
					[MIDDLE - 8, y - size - 4],
					[MIDDLE + 3, y - size + 2],
				],
				"d",
			),
		);
		return;
	}
	if (view === "up") return;
	figure.draw(
		flat(
			[
				[MIDDLE - 3, y - size + 3],
				[MIDDLE, y - size - 6],
				[MIDDLE + 3, y - size + 3],
			],
			"d",
		),
	);
}

/** One of the fins at its sides. */
function drawFin(figure: Figure, side: -1 | 1, y: number, size: number, frame: number): void {
	let x = MIDDLE + side * (size - 1.6);
	let up = frame % 2 === 0 ? -4 : 1;
	figure.draw(
		flat(
			[
				[x, y - 1],
				[x + side * 7, y + up - 2],
				[x + side * 7.6, y + up + 3],
				[x + side * 4, y + up + 5],
				[x, y + 4],
			],
			"d",
		),
	);
}

/** Its spines, short while it is calm and long when it is full; an attack leaves it with none. */
function drawSpines(figure: Figure, y: number, size: number, long: number): void {
	if (long <= 0) return;
	for (let index = 0; index < SPINES; index++) {
		let turn = ((index + 0.5) / SPINES) * Math.PI * 2;
		let [across, down] = [Math.cos(turn), Math.sin(turn)];
		figure.draw(
			limb(
				[
					[MIDDLE + across * (size - 1), y + down * (size - 1)],
					[MIDDLE + across * (size + long), y + down * (size + long)],
				],
				1.3,
				0.5,
				"wW",
			),
		);
	}
}

/** The face: eyes far apart, and a small round mouth that opens as it swells. */
function drawFace(figure: Figure, y: number, size: number, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isShut = isHurt || isTired;
	let isSide = view === "side";
	let spots = isSide ? [3.4] : [-size * 0.5, size * 0.5];
	for (let across of spots) {
		let x = MIDDLE + across + (isSide ? 1 : 0);
		if (isShut) {
			figure.mark(pixels(["o.o", ".o.", "o.o"], Math.round(x - 1), Math.round(y - 4)));
			continue;
		}
		figure.mark(ball(x, y - 3, 2.8, 2.8, "o"), ball(x, y - 3, 2, 2, "w"));
		figure.mark(ball(x + (isSide ? 0.8 : 0), y - 3 + (thrust < 0 ? 0.6 : 0), 1, 1.2, "x"));
	}
	let lips = thrust < 0 ? 2.2 : 1.5;
	let x = MIDDLE + (isSide ? size - 1 : 0);
	figure.draw(ball(x, y + 2.6, lips + 0.6, lips, "e"));
	figure.mark(ball(x + (isSide ? 0.6 : 0), y + 2.6, lips * 0.5, lips * 0.5, "o"));
}

/** Its body over the floor, as full as the moment asks. */
function draw(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	let { frame, isTired, pose, sink, thrust, view } = moment;
	let isDown = pose === "fall" && frame === 1;
	let full = thrust < 0 ? -thrust : 0;
	let size = 7.6 + full * 4.6 - (thrust > 0 ? thrust * 0.8 : 0);
	let y = FLOOR - FLOATS + sink * 1.6 - full * 2 + (isTired ? 5 : 0);
	if (isDown) y = FLOOR - 5;
	let still = isDown ? { ...moment, frame: 0 } : moment;
	drawTail(figure, y, size, still);
	drawSpines(figure, y, size, thrust > 0 ? 0 : 1.6 + full * 4.4);
	if (view !== "side")
		for (let side of [-1, 1] as const) drawFin(figure, side, y, size, still.frame);
	let drawBall = () => {
		figure.draw(ball(MIDDLE, y, size + (view === "side" ? 1.6 : 0), isDown ? 5.4 : size, "abc"));
		if (view !== "up")
			figure.mark(
				ball(MIDDLE + (view === "side" ? 1 : 0), y + size * 0.55, size * 0.72, size * 0.36, "yY"),
			);
		for (let [across, down] of [
			[-0.42, -0.62],
			[0.1, -0.74],
			[0.5, -0.5],
			...(view === "up"
				? [
						[-0.5, 0.1],
						[0.2, 0.3],
						[0, -0.2],
					]
				: []),
		] as const)
			figure.mark(ball(MIDDLE + across! * size, y + down! * size, 1.4, 1, "c"));
		if (view === "side") drawFin(figure, -1, y + 1, 5, still.frame);
		if (view !== "up") {
			drawFace(figure, y, size, moment);
			return;
		}
		figure.draw(
			flat(
				[
					[MIDDLE - 1.6, y + size * 0.3],
					[MIDDLE - 5, y + size + 4],
					[MIDDLE, y + size + 1.6],
					[MIDDLE + 5, y + size + 4],
					[MIDDLE + 1.6, y + size * 0.3],
				],
				"d",
			),
		);
	};
	figure.head([MIDDLE, y + size], drawBall);
	return figure;
}

/** The Pufferfish. */
export const PUFFER: StyleCreature = {
	head: 28,
	drawing: {
		width: SIZE.width,
		height: SIZE.height,
		feet: [MIDDLE, FLOOR],
		shadow: 0.8,
		rest: null,
		draw,
		palettes: coatsOf({
			a: "#fff0a0",
			b: "#f0b840",
			c: "#a86828",
			d: "#48d0c8",
			e: "#f08878",
			f: "#20687c",
			y: "#fffae8",
			Y: "#e0ccb0",
			w: "#ffffff",
			W: "#c8b8a8",
			x: "#30183c",
		}),
	},
};

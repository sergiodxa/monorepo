/**
 * Raiju, the beast that comes down with the thunder: long and quick as a marten, with a mane that stands up like a
 * storm and three tails that end in bolts. It never stays still, not even to rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../../styles/look";
import type { Moment } from "../creature";
import type { Figure as FigureOf, Point } from "../figure";

import { canvasOf } from "../bosses/great";
import { coatsOf } from "../creature";
import { ball, choose, flat, limb, pixels, shaped } from "../figure";
import { drawEyes } from "../human";

import { bolt, burst, isDown, isRaising } from "./parts";

const CANVAS = { width: 140, height: 98, feet: [68, 86], scale: 1.35 } as const;
const { figure: blank, size } = canvasOf(CANVAS);
const FEET: Point = [...CANVAS.feet];

/** Its three tails from their root: a brush each, with a bolt at its end. */
function drawTails(
	figure: FigureOf,
	[x, y]: Point,
	moment: Moment,
	ends: ReadonlyArray<Point>,
): void {
	let sway = moment.frame % 2 === 0 ? 1.4 : -1.4;
	for (let [index, [across, up]] of ends.entries()) {
		let end: Point = [x + across, y - up + sway * (index - 1)];
		let half: Point = [x + across * 0.6, y - up * 0.28];
		figure.draw(shaped([[x, y], half, [x + across * 0.8, y - up * 0.6]], [3, 4.4, 3.4], "abc"));
		figure.draw(
			bolt(
				[x + across * 0.76, y - up * 0.5],
				[end[0] + across * 0.16, end[1] - 8],
				5.4,
				moment.phase > 0 ? "d" : "e",
			),
		);
	}
}

/** One leg with sparks at its foot. */
function drawLeg(
	figure: FigureOf,
	[x, y]: Point,
	[toX, toY]: Point,
	bend: number,
	tones: string,
): void {
	figure.draw(
		shaped(
			[
				[x, y],
				[(x + toX) / 2 + bend, (y + toY) / 2],
				[toX, toY - 2],
			],
			[6, 4, 2.6],
			tones,
		),
	);
	figure.draw(ball(toX + 1.6, toY - 1.8, 4.6, 2.4, "de"));
	figure.mark(pixels(["o.o"], Math.round(toX + 1), Math.round(toY - 2)));
}

/** The mane, spikes that go back from a head or stand on end around it. */
function drawMane(figure: FigureOf, [x, y]: Point, moment: Moment, way: number): void {
	let { phase, thrust } = moment;
	let long = choose(
		17 + phase * 3,
		[moment.isTired, 12],
		[thrust < 0 || isRaising(moment), 22 + phase * 3],
	);
	figure.draw(
		...[-70, -40, -12, 16, 44].map((angle, index) => {
			let turn = ((angle + 180) * Math.PI) / 180;
			let [dx, dy] = [Math.cos(turn) * way, Math.sin(turn)];
			let far = long * (index % 2 === 0 ? 1 : 1.2);
			return flat(
				[
					[x - dy * 5, y + dx * 5],
					[x + dx * far, y + dy * far],
					[x + dy * 5, y - dx * 5],
				],
				index % 2 === 0 ? "e" : "d",
			);
		}),
	);
}

/** Its head from the side: a short snout, long ears and a stripe of light over the eye. */
function drawSideHead(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust } = moment;
	let jaw = choose(0, [isRaising(moment), 6], [thrust > 0, 7], [isTired || isHurt, 3]);
	let ears = thrust < 0 ? 5 : 0;
	drawMane(figure, [x - 4, y + 1], moment, 1);
	figure.draw(
		flat(
			[
				[x - 5, y - 5],
				[x - 12 - ears, y - 20 + ears],
				[x + 1, y - 8],
			],
			"c",
		),
	);
	if (jaw > 0) {
		figure.draw(
			limb(
				[
					[x + 2, y + 4],
					[x + 12, y + 4 + jaw],
				],
				2.8,
				1.8,
				"bc",
			),
		);
		figure.mark(
			flat(
				[
					[x + 3, y + 3],
					[x + 14, y + 3],
					[x + 12, y + 3 + jaw * 0.8],
				],
				"r",
			),
		);
	}
	figure.draw(
		ball(x, y, 9.6, 8.4, "abc"),
		limb(
			[
				[x + 5, y + 1],
				[x + 14, y + 2],
			],
			4.8,
			3,
			"abc",
		),
	);
	figure.mark(
		pixels(["oo", "oo"], Math.round(x + 15), Math.round(y - 1)),
		limb(
			[
				[x + 6, y + 4],
				[x + 14, y + 4.4],
			],
			1,
			0.8,
			"d",
		),
		...(jaw > 0 ? [pixels(["w.w.w"], Math.round(x + 8), Math.round(y + 4))] : []),
	);
	drawEyes(figure, [x + 2, y - 3], moment, [".oo", "xxo", ".xx"], 1);
	figure.mark(bolt([x + 3, y - 5], [x - 8, y - 7], 1.8, "e"));
	figure.draw(
		flat(
			[
				[x - 3, y - 6],
				[x - 7 - ears, y - 24 + ears],
				[x + 5, y - 7],
			],
			"a",
		),
	);
}

/** It from the side. */
function drawSide(figure: FigureOf, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let [x, floor] = FEET;
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	let back = floor - 27 + sink + crouch * 6 - leap * 6 + (isTired ? 8 : 0);
	let head: Point = [
		x + 33 + leap * 7 - crouch * 7 - (isHurt ? 5 : 0),
		back - 13 + crouch * 9 + (isTired ? 14 : 0),
	];
	let foot = (across: number, stride: number, isFront: boolean): Point => [
		x + across + stride * 6 + leap * (isFront ? 16 : -14),
		floor - Math.max(0, stride) * 3 - leap * (isFront ? 13 : 4),
	];
	drawLeg(figure, [x - 18, back + 5], foot(-17, -step, false), -4, "cc");
	drawLeg(figure, [x + 22, back + 5], foot(24, step, true), 1, "cc");
	drawTails(
		figure,
		[x - 27, back - 2],
		moment,
		isTired
			? [
					[-24, -2],
					[-27, -10],
					[-19, -16],
				]
			: [
					[-14, 32 - leap * 14],
					[-25, 21 - leap * 10],
					[-28, 6],
				],
	);
	figure.draw(
		...[-20, -11, -2, 7, 16].map((across, index) =>
			flat(
				[
					[x + across - 4, back - 5],
					[x + across - 8 - leap * 3, back - 15 - (index % 2) * 4 - moment.phase * 2],
					[x + across + 5, back - 5],
				],
				index % 2 === 0 ? "e" : "d",
			),
		),
		ball(x - 18, back + 1, 13, 9, "abc"),
		ball(x - 2, back, 15, 7.6, "abc"),
		ball(x + 15, back, 14, 10.4, "abc"),
	);
	figure.mark(
		bolt([x - 25, back - 2], [x - 12, back + 5], 2.6, "e"),
		bolt([x - 7, back - 3], [x + 6, back + 4], 2.6, "e"),
		ball(x + 21, back + 6, 6, 4, "d"),
	);
	drawLeg(figure, [x - 23, back + 5], foot(-25, step, false), -4, "abc");
	drawLeg(figure, [x + 14, back + 6], foot(14, -step, true), 1, "abc");
	figure.draw(limb([[x + 20, back - 2], head], 9, 7, "abc"));
	figure.head([head[0] - 6, head[1] + 5], () => drawSideHead(figure, head, moment));
	drawSparks(figure, moment);
}

/** The light that jumps off it as it gathers a bolt, and all the time once it is angry. */
function drawSparks(figure: FigureOf, moment: Moment): void {
	let { frame, isTired, phase, thrust } = moment;
	if (isTired || (phase === 0 && thrust >= 0 && !isRaising(moment))) return;
	let [x, y] = FEET;
	let places: ReadonlyArray<Point> = [
		[-41, 22],
		[38, 10],
		[-6, 58],
		[44, 52],
		[-46, 6],
	];
	for (let [index, [across, up]] of places.slice(0, 3 + phase).entries()) {
		let way = (index + frame) % 2 === 0 ? 5 : -5;
		figure.mark(bolt([x + across, y - up], [x + across + way, y - up - 9], 2.6, "d"));
	}
}

/** Its head from the front, in the middle of its mane. */
function drawFrontHead(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, phase, thrust } = moment;
	let wide = choose(
		17 + phase * 3,
		[isTired, 14],
		[thrust < 0 || isRaising(moment), 22 + phase * 3],
	);
	figure.draw(
		burst(
			[x, y],
			{
				count: 11,
				inner: 11,
				outer: [wide, wide * 0.8, wide * 1.15],
				turn: moment.frame % 2 === 0 ? 0 : 5,
			},
			"e",
		),
	);
	figure.mark(
		burst([x, y], { count: 11, inner: 9, outer: [wide * 0.7, wide * 0.6], turn: 12 }, "d"),
	);
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 2, y - 6],
					[x + side * (10 + (thrust < 0 ? 5 : 0)), y - 24 + (thrust < 0 ? 5 : 0)],
					[x + side * 10, y - 3],
				],
				"a",
			),
			flat(
				[
					[x + side * 5, y - 7],
					[x + side * 9, y - 18],
					[x + side * 8.6, y - 5],
				],
				"c",
			),
		);
	let gape = choose(0, [isRaising(moment) || thrust > 0, 4], [isHurt || isTired, 2]);
	figure.draw(
		ball(x, y, 10.4, 8.8, "abc"),
		ball(x, y + 5 + gape * 0.4, 5.6, 4.4 + gape * 0.5, "db"),
	);
	figure.mark(pixels(["oooo", ".oo."], Math.round(x - 2), Math.round(y + 2)));
	if (gape > 0)
		figure.mark(
			ball(x, y + 7 + gape * 0.3, 3.4, gape * 0.7, "r"),
			pixels(["w..w"], Math.round(x - 2), Math.round(y + 5)),
		);
	drawEyes(figure, [x, y - 3], moment, ["oo..", "xxo.", ".xx."], 2);
	figure.mark(bolt([x, y - 9], [x, y - 1], 2, "e"));
}

/** It from the front or from behind. */
function drawFacing(figure: FigureOf, moment: Moment): void {
	let { isTired, sink, step, thrust, view } = moment;
	let [x, floor] = FEET;
	let isBack = view === "up";
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	let low = sink + crouch * 5 + (isTired ? 7 : 0);
	let tails = (): void =>
		drawTails(
			figure,
			[x, floor - 20 + low],
			moment,
			isTired
				? [
						[-24, 2],
						[2, isBack ? -8 : 20],
						[25, 2],
					]
				: [
						[-26, 30],
						[3, isBack ? 38 : 46],
						[27, 28],
					],
		);
	let head: Point = [x, floor - (isBack ? 39 + leap * 6 : 32) + low + (isBack ? 0 : leap * 8)];
	if (isBack)
		figure.head([head[0], head[1] + 6], () => {
			drawBack(figure, head, moment);
		});
	else tails();
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 9, floor - 18 + low],
			[x + side * 13 - 2, floor - 4],
			side * 2,
			"cc",
		);
	figure.draw(ball(x, floor - 20 + low - leap * 3, 13, 12, "abc"));
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 8, floor - 16 + low],
			[
				x + side * (8 + leap * 8) - 2,
				floor - Math.max(0, step * side) * 3 + leap * (isBack ? -6 : 3),
			],
			side,
			"abc",
		);
	if (isBack) {
		figure.mark(bolt([x, floor - 31 + low], [x, floor - 12 + low], 4, "e"));
		tails();
	} else figure.head([head[0], head[1] + 7], () => drawFrontHead(figure, head, moment));
	drawSparks(figure, moment);
}

/** Its head from behind. */
function drawBack(figure: FigureOf, [x, y]: Point, moment: Moment): void {
	let wide = choose(
		17 + moment.phase * 3,
		[moment.isTired, 14],
		[moment.thrust < 0 || isRaising(moment), 22 + moment.phase * 3],
	);
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 2, y - 6],
					[x + side * 10, y - 24],
					[x + side * 10, y - 3],
				],
				"b",
			),
		);
	figure.draw(ball(x, y, 10, 9, "abc"));
	figure.draw(
		burst([x, y + 4], { count: 11, inner: 9, outer: [wide * 0.9, wide * 0.7], turn: 8 }, "e"),
	);
	figure.mark(burst([x, y + 4], { count: 11, inner: 6, outer: [wide * 0.6, wide * 0.5] }, "d"));
}

/** It on its side, with its tails gone out. */
function drawFallen(figure: FigureOf, moment: Moment): void {
	let [x, y] = FEET;
	let still: Moment = { ...moment, isHurt: false, isTired: true, phase: 0, thrust: 0 };
	drawTails(figure, [x - 24, y - 8], still, [
		[-22, 0],
		[-26, 8],
		[-20, -4],
	]);
	figure.draw(
		ball(x - 16, y - 9, 14, 8, "abc"),
		ball(x + 2, y - 9, 15, 7.4, "abc"),
		ball(x + 14, y - 9, 12, 8.6, "abc"),
	);
	drawLeg(figure, [x - 20, y - 7], [x - 8, y + 1], 0, "abc");
	drawLeg(figure, [x + 12, y - 5], [x + 23, y + 2], 0, "abc");
	figure.head([x + 24, y - 6], () => drawSideHead(figure, [x + 31, y - 8], still));
}

/** Draws it in a moment. */
function drawRaiju(moment: Moment): FigureOf {
	let figure = blank();
	let draw = isDown(moment) ? drawFallen : choose(drawFacing, [moment.view === "side", drawSide]);
	draw(figure, moment);
	return figure;
}

/** The lord of thunder. */
export const RAIJU: StyleCreature = {
	head: 100,
	drawing: {
		...size,
		shadow: 2.6,
		rest: null,
		extras: ["drink"],
		draw: drawRaiju,
		palettes: coatsOf({
			a: "#8c80f0",
			b: "#5444b0",
			c: "#302870",
			d: "#fffcc8",
			e: "#ffe048",
			f: "#c89020",
			r: "#c03868",
			x: "#70f8ff",
		}),
	},
};

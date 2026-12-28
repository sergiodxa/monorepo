/**
 * The Basilisk: a low lizard on six thick legs with a wide head and one crest, which lies along its neck and stands up
 * open as its eyes light to look at somebody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, curve, Figure, flat, limb, reach, shaped } from "../../creatures/figure";

/** The size of its drawing, its middle and the line of its feet. */
const SIZE = { width: 58, height: 44 } as const;
const MIDDLE = 29;
const FLOOR = 38;

/** Whether its crest is up, which is all through its look. */
function isLooking({ isHurt, thrust }: Moment): boolean {
	return thrust !== 0 && !isHurt;
}

/** The crest: four broad points, opened from one angle to another. */
function drawCrest(figure: Figure, at: Point, [from, to]: Point, long: number): void {
	let edgeOf = (size: number): Point[] =>
		Array.from({ length: 7 }, (_, index) =>
			reach(at, from + ((to - from) * index) / 6, index % 2 === 0 ? size : size * 0.72),
		);
	figure.draw(flat([at, ...edgeOf(long)], "e"));
	figure.mark(flat([at, ...edgeOf(long * 0.68)], "d"));
}

/** An eye, wide and round, that fills with light as it looks. */
function drawEye(figure: Figure, [x, y]: Point, moment: Moment): void {
	figure.draw(ball(x, y, 3.4, 3.4, "ab"));
	if (moment.isHurt || moment.isTired) {
		figure.mark(
			limb(
				[
					[x - 2, y + 0.6],
					[x + 2, y + 0.6],
				],
				0.7,
				0.7,
				"o",
			),
		);
		return;
	}
	let isLit = isLooking(moment);
	figure.mark(
		ball(x, y, 2.6, 2.6, isLit ? "w" : "x"),
		isLit ? ball(x, y, 1.4, 1.4, "x") : ball(x, y, 0.8, 2, "o"),
	);
}

/** A leg of a lizard: a thick thigh, a knee that bends up, a thin shank and a flat foot with its claws, turned one way. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, tones: string, way: number): void {
	let isSplayed = Math.abs(x - hip[0]) > 5;
	let knee: Point = isSplayed ? [x - way * 2.4, hip[1] - 2] : [hip[0] + 3, (hip[1] + y) / 2 - 0.2];
	figure.draw(shaped([hip, knee, [x, y]], [4, 2.3, 1.2], tones));
	let at = (across: number, down: number): Point => [x + across * way, y + down];
	let tone = tones[1] ?? "c";
	figure.draw(flat([at(-1.6, -0.6), at(1.4, -0.6), at(5.4, 1.2), at(5, 2.6), at(-2.8, 2.6)], tone));
	figure.mark(ball(...at(4.8, 1.9), 0.8, 0.9, "y"), ball(...at(2.4, 1.9), 0.8, 0.9, "y"));
}

/** Its head from the side, with the crest behind it. */
function drawProfile(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isUp = isLooking(moment);
	let gape = moment.thrust > 0 ? 3 : 0;
	drawCrest(
		figure,
		isUp ? [x - 2, y] : [x - 3, y + 1],
		isUp ? [-84, 24] : [-92, -34],
		isUp ? 18 : 15,
	);
	figure.draw(
		limb(
			[
				[x, y + 4],
				[x + 9, y + 4.4 + gape],
			],
			3.4,
			2,
			"y",
		),
	);
	figure.draw(
		ball(x, y, 8.4, 6.8, "abc"),
		limb(
			[
				[x + 3, y + 1],
				[x + 10.6, y + 1.6],
			],
			4.4,
			2.8,
			"abc",
		),
	);
	drawEye(figure, [x + 2.4, y - 3], moment);
}

/** It from its side, facing right. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let hit = Math.max(0, thrust);
	let rise = Math.max(0, -thrust) * 3;
	let y = 22.6 + sink * 0.7;
	let x = 25 + hit * 2 - (isHurt ? 2 : 0);
	figure.draw(
		limb(
			curve([
				[x - 8, y],
				[x - 17, y + 5],
				[x - 22, y],
				[x - 19, y - 6],
			]),
			5.6,
			0.9,
			"abc",
		),
	);
	for (let [index, hip] of [-4, 5].entries())
		drawLeg(
			figure,
			[x + hip, y + 3],
			[x + hip + 1 + (index === 0 ? -step : step) * 2, FLOOR - 3.6],
			"cc",
			1,
		);
	figure.draw(
		limb(
			[
				[x - 7, y],
				[x + 9, y - 1 - rise * 0.6],
			],
			6.4,
			6.4,
			"abc",
		),
	);
	figure.mark(
		limb(
			[
				[x - 7, y + 4.6],
				[x + 9, y + 3.6 - rise * 0.6],
			],
			2.4,
			2.4,
			"y",
		),
	);
	for (let [index, hip] of [-9, 0.5, 10].entries()) {
		let stride = index % 2 === 0 ? step : -step;
		drawLeg(
			figure,
			[x + hip, y + 3],
			[x + hip + stride * 2.4, FLOOR - 2.4 - Math.max(0, stride) * 1.4],
			"abc",
			1,
		);
	}
	let head: Point = [x + 14 + hit * 2, y - 5 - rise + (isTired ? 5 : 0) + hit];
	figure.head([head[0] - 4, head[1] + 3], () => drawProfile(figure, head, moment));
}

/** Its six legs, three to each side, from the front or from behind. */
function drawLegs(figure: Figure, { step }: Moment, y: number): void {
	for (let [index, down] of [-4, 2, 8].entries())
		for (let side of [-1, 1]) {
			let stride = (index % 2 === 0 ? step : -step) * side;
			let foot: Point = [
				MIDDLE + side * (15 + (index === 1 ? 2 : 0)),
				Math.min(FLOOR - 2.6, y + down + 4) - Math.max(0, stride) * 1.8,
			];
			drawLeg(figure, [MIDDLE + side * 7, y + down], foot, index === 0 ? "cc" : "abc", side);
		}
}

/** It from the front: a wide face before everything else. */
function drawDown(figure: Figure, moment: Moment): void {
	let { isTired, sink, thrust } = moment;
	let isUp = isLooking(moment);
	let hit = Math.max(0, thrust);
	let y = 23 + sink * 0.7;
	figure.draw(
		limb(
			curve([
				[MIDDLE + 5, y - 4],
				[MIDDLE + 16, y - 7],
				[MIDDLE + 22, y - 5],
				[MIDDLE + 21, y + 1],
			]),
			4,
			1.8,
			"abc",
		),
	);
	drawLegs(figure, moment, y);
	figure.draw(ball(MIDDLE, y, 11, 9, "abc"));
	let face = y + 4 + (isTired ? 3 : 0) + hit * 2 - Math.max(0, -thrust) * 2;
	figure.head([MIDDLE, face + 4], () => {
		drawCrest(figure, [MIDDLE, face], isUp ? [-70, 70] : [-44, 44], isUp ? 20 : 14);
		figure.draw(ball(MIDDLE, face, 11, 7.4, "abc"), ball(MIDDLE, face + 3.6, 8.6, 5, "abc"));
		figure.mark(ball(MIDDLE, face + 6, 7, 2.2, "y"));
		figure.mark(
			hit > 0
				? ball(MIDDLE, face + 5, 4.6, 2.2, "o")
				: limb(
						[
							[MIDDLE - 6.6, face + 4],
							[MIDDLE + 6.6, face + 4],
						],
						0.5,
						0.5,
						"o",
					),
		);
		for (let side of [-1, 1]) drawEye(figure, [MIDDLE + side * 6.6, face - 3], moment);
	});
}

/** It from behind, its tail before the rest. */
function drawUp(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let isUp = isLooking(moment);
	let y = 25 + sink * 0.7;
	let face = y - 8 + (isTired ? 3 : 0) - Math.max(0, thrust) * 2;
	let drawHead = (): void => {
		if (isUp) drawCrest(figure, [MIDDLE, face], [-74, 74], 18);
		figure.draw(ball(MIDDLE, face, 9.6, 7, "abc"));
		for (let side of [-1, 1]) figure.draw(ball(MIDDLE + side * 6.6, face - 2.6, 3.2, 3.2, "ab"));
	};
	figure.head([MIDDLE, face + 4], drawHead);
	drawLegs(figure, moment, y);
	figure.draw(ball(MIDDLE, y + 1, 11, 9.4, "abc"));
	if (!isUp)
		figure.head([MIDDLE, face + 4], () =>
			drawCrest(figure, [MIDDLE, face - 1], isHurt ? [122, 238] : [140, 220], 13),
		);
	figure.draw(
		limb(
			curve([
				[MIDDLE, y + 6],
				[MIDDLE + 2 - step, y + 11],
				[MIDDLE + 11 - step, y + 11],
				[MIDDLE + 14, y + 6],
			]),
			4.6,
			1.8,
			"abc",
		),
	);
}

/** Draws it in a moment, from the side it is seen. */
function drawBasilisk(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	({ down: drawDown, side: drawSide, up: drawUp })[moment.view](figure, moment);
	return figure;
}

/** The Basilisk. */
export const BASILISK: StyleCreature = {
	head: 24,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FLOOR],
		shadow: 1.6,
		rest: "back",
		draw: drawBasilisk,
		palettes: coatsOf({
			a: "#e0d850",
			b: "#a09c30",
			c: "#5c6030",
			d: "#ff9c48",
			e: "#d84838",
			y: "#fff4cc",
			x: "#ffe850",
		}),
	},
};

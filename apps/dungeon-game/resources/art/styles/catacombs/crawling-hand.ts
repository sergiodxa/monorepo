/**
 * The Crawling Hand: the hand of a statue nobody remembers, of a stone as blue as ice, that walks on its fingers
 * with a piece of its sleeve behind. Its five fingers always open and close as one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, reach, shaped } from "../../creatures/figure";

/** The size of its drawing, and the place its fingertips rest on. */
const FRAME = { width: 44, height: 38 } as const;
const FEET: Point = [22, 32];

/** What its fingers are doing: they walk, stand open over the wrist, close around something or lie flat. */
type Grasp = "walk" | "open" | "closed" | "flat";

/** What its fingers do in a moment. */
function graspOf({ isHurt, isTired, thrust }: Moment): Grasp {
	return choose<Grasp>(
		"walk",
		[isHurt, "walk"],
		[isTired, "flat"],
		[thrust < 0, "open"],
		[thrust > 0, "closed"],
	);
}

/**
 * A finger of stone through its joints: it narrows between them, swells at the knuckle where it bends, and ends in a
 * pointed nail that shines.
 */
function drawFinger(
	figure: Figure,
	[root, knuckle, tip]: readonly [Point, Point, Point],
	moment: Moment,
	width = 1.9,
): void {
	let halfway = (from: Point, to: Point): Point => [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
	let [low, high] = [halfway(root, knuckle), halfway(knuckle, tip)];
	let long = Math.hypot(tip[0] - high[0], tip[1] - high[1]) || 1;
	let [ahead, down] = [(tip[0] - high[0]) / long, (tip[1] - high[1]) / long];
	let nail = (along: number, across: number): Point => [
		tip[0] + ahead * along - down * across,
		tip[1] + down * along + ahead * across,
	];
	figure.draw(
		shaped(
			[root, low, knuckle, high, tip],
			[width + 0.5, width * 0.72, width + 0.6, width * 0.7, width * 0.62],
			"abc",
		),
		flat(
			[nail(-1.6, -1.5), nail(1.8, 0), nail(-1.6, 1.5)],
			moment.isHurt || moment.isTired ? "i" : "x",
		),
	);
	figure.mark(ball(knuckle[0] - 0.4, knuckle[1] - 0.7, 0.9, 0.7, "i"));
}

/** Its sleeve: a cuff with a band of trim whose edge, away from the hand, is torn. */
function drawCuff(figure: Figure, wrist: Point, angle: number): void {
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across);
	figure.draw(
		flat(
			[
				at(0, -3.6),
				at(0, 3.6),
				at(5, 4.8),
				at(8, 4),
				at(6, 2.2),
				at(9, 0.6),
				at(6.4, -1.4),
				at(8.4, -3.6),
				at(5, -4.8),
			],
			"e",
		),
	);
	figure.mark(limb([at(5.4, -3), at(5.4, 3)], 0.6, 0.6, "f"));
	figure.draw(limb([at(0.6, -3.4), at(0.6, 3.4)], 1.4, 1.4, "yY"));
}

/** The back of the hand, or its palm: a block of stone that widens to the knuckles, with its cracks. */
function drawPalm(
	figure: Figure,
	[x, y]: Point,
	wide: number,
	tall: number,
	knuckles: "above" | "below" | "ahead" = "below",
): void {
	let turn = { above: 180, below: 0, ahead: -90 }[knuckles];
	let [cosine, sine] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
	let [half, deep] = knuckles === "ahead" ? [tall, wide] : [wide, tall];
	let at = (across: number, down: number): Point => [
		x + across * half * cosine - down * deep * sine,
		y + across * half * sine + down * deep * cosine,
	];
	figure.draw(
		flat([at(-0.6, -1), at(0.6, -1), at(1, 0.1), at(0.9, 0.9), at(-0.9, 0.9), at(-1, 0.1)], "c"),
		ball(x - 0.4, y - 0.6, wide * 0.94, tall * 0.94, "abb"),
	);
	figure.mark(
		limb(
			[
				[x - 2.6, y - 1.4],
				[x - 0.6, y + 0.4],
				[x - 1.4, y + 2.4],
			],
			0.5,
			0.4,
			"c",
		),
	);
}

/** It on its fingers, seen from its side: the wrist behind, high, and the fingers arched before it. */
function drawWalkSide(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step } = moment;
	let [x, y] = [19 + (isHurt ? -2 : 0), 20 + sink - (isHurt ? 2 : 0)];
	drawCuff(figure, [x - 5, y - 1], isHurt ? -52 : -72);
	for (let [index, across] of [18.6, 12.4, 6].entries()) {
		let stride = (index % 2 === 0 ? step : -step) * 1.8;
		let lifted = Math.max(0, index % 2 === 0 ? step : -step) * 1.6;
		let tip: Point = [x + across + stride + (isHurt ? 2 : 0), 31 - lifted - (isHurt ? 3 : 0)];
		drawFinger(
			figure,
			[[x + 3, y - 1.4 + index * 0.6], [x + 4 + across * 0.46, y - 6.4 + index * 2.4], tip],
			moment,
			2,
		);
	}
	drawPalm(figure, [x, y], 6.4, 4.6, "ahead");
	drawFinger(
		figure,
		[
			[x - 2.6, y + 1],
			[x - 4, y + 5],
			[x - 2.4 - step * 1.6, 31 - (isHurt ? 2 : 0)],
		],
		moment,
		2.1,
	);
}

/** It on its fingers, seen from the front or from behind, where the sleeve is before the hand. */
function drawWalkFacing(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, view } = moment;
	let isUp = view === "up";
	let [x, y] = [22, 20 + sink - (isHurt ? 2 : 0)];
	let spread = isHurt ? 1.24 : 1;
	if (!isUp) drawCuff(figure, [x, y - 3.4], 0);
	let turn = isUp ? -1 : 1;
	let drawFingers = (): void => {
		for (let [index, across] of [-6, -2, 2, 6].entries()) {
			let lifted = Math.max(0, index % 2 === 0 ? step : -step) * 1.8 + (isHurt ? 2 : 0);
			let low = isUp ? 27.6 : 31;
			drawFinger(
				figure,
				[
					[x + across * 0.7, y + (isUp ? -1 : 2)],
					[x + across * 1.3 * spread, y + (isUp ? -5.4 : 1) + Math.abs(across) * 0.2],
					[x + across * 1.9 * spread, low - lifted - Math.abs(across) * 0.3],
				],
				moment,
				1.6,
			);
		}
	};
	if (isUp) drawFingers();
	else drawPalm(figure, [x, y], 6.8, 5);
	drawFinger(
		figure,
		[
			[x + turn * 5, y - 0.6],
			[x + turn * 11.4 * spread, y - 1.6],
			[x + turn * 14 * spread, 27 - Math.max(0, step) - (isHurt ? 2 : 0)],
		],
		moment,
		2.1,
	);
	if (isUp) {
		drawPalm(figure, [x, y + 1], 6.8, 5.4, "above");
		drawCuff(figure, [x, y + 4], 180);
	} else drawFingers();
}

/** It upright on its wrist, with the five fingers open and a little bent towards what it is about to grab. */
function drawOpen(figure: Figure, moment: Moment): void {
	let { frame, view } = moment;
	let isSide = view === "side";
	let [x, y] = [22 + (isSide ? -2 : 0), 21];
	let bend = isSide ? 3.4 : 0;
	drawCuff(figure, [x, y + 3], 180);
	let drawFingers = (): void => {
		for (let across of [-6, -2.2, 2.2, 6]) {
			let out = isSide ? across * 0.72 : across;
			let tall = 13.4 - Math.abs(across) * 0.36 + frame;
			drawFinger(
				figure,
				[
					[x + out * 0.7, y - 2],
					[x + out * 1.3 + bend * 0.4, y - tall * 0.62],
					[x + out * 1.6 + bend * 1.4, y - tall],
				],
				moment,
			);
		}
		let turn = view === "up" ? -1 : 1;
		drawFinger(
			figure,
			[
				[x + turn * 4, y + 1],
				[x + turn * 9.4, y - 1.6],
				[x + turn * 11.4 + bend * 0.2, y - 6 - frame],
			],
			moment,
			2.1,
		);
	};
	if (view === "up") drawFingers();
	drawPalm(figure, [x, y], isSide ? 5.4 : 6.8, 5.8, "above");
	if (view !== "up") drawFingers();
}

/** Its fingers closed around something, all of them together, with the hand low and stretched after them. */
function drawClosed(figure: Figure, moment: Moment): void {
	let { frame, view } = moment;
	if (view === "side") {
		let [x, y] = [21 + frame * 2, 23];
		drawCuff(figure, [x - 6, y], -86);
		drawFinger(
			figure,
			[
				[x - 1, y + 3],
				[x + 4, y + 6],
				[x + 8, y + 4.4],
			],
			moment,
			2.1,
		);
		drawPalm(figure, [x, y], 6.6, 5.2, "ahead");
		for (let down of [0, 1.5, 3, 4.5])
			drawFinger(
				figure,
				[
					[x + 3.6, y - 3.4 + down],
					[x + 10 - down * 0.4, y - 3 + down],
					[x + 8 - down * 0.4, y + 2.4 + down * 0.6],
				],
				moment,
			);
		return;
	}
	let isUp = view === "up";
	let [x, y] = [22, isUp ? 21 - frame : 22 + frame];
	if (!isUp) drawCuff(figure, [x, y - 4], 0);
	let drawFingers = (): void => {
		for (let across of [-5.4, -1.8, 1.8, 5.4]) {
			let tip: Point = isUp ? [x + across * 0.8, y - 5] : [x + across * 0.8, y + 6.4];
			drawFinger(
				figure,
				[[x + across, y - (isUp ? 1 : 0)], [x + across * 1.1, y + (isUp ? -7 : 2.4)], tip],
				moment,
				2.1,
			);
		}
	};
	if (isUp) drawFingers();
	drawPalm(figure, [x, y], 7.4, 5.6, isUp ? "above" : "below");
	if (!isUp) drawFingers();
	let turn = isUp ? -1 : 1;
	drawFinger(
		figure,
		[
			[x + turn * 6.6, y + 1],
			[x + turn * 7.4, y + (isUp ? -3 : 5)],
			[x + turn * 3.4, y + (isUp ? -6 : 7.6)],
		],
		moment,
		2.1,
	);
	if (isUp) drawCuff(figure, [x, y + 4], 180);
}

/** It out of breath: the palm on the floor and the fingers stretched around it. */
function drawFlat(figure: Figure, moment: Moment): void {
	let { frame, view } = moment;
	let y = 28 - frame * 0.6;
	let isUp = view === "up";
	let x = view === "side" ? 18 : 22;
	if (view === "side") drawCuff(figure, [x - 5, y], -86);
	else if (!isUp) drawCuff(figure, [x, y - 3], 0);
	for (let [index, across] of [-6, -2, 2, 6].entries()) {
		let joints: [Point, Point, Point] =
			view === "side"
				? [
						[x + 3, y - 1],
						[x + 9 - index * 0.6, y - 4 + index * 1.8],
						[x + 15 - index * 1.4, y - 2 + index * 1.7],
					]
				: [
						[x + across * 0.7, y],
						[x + across * 1.2, y + (isUp ? -4.6 : 1)],
						[x + across * 1.7, y + (isUp ? -8 : 4) + Math.abs(across) * (isUp ? 0.4 : -0.2)],
					];
		drawFinger(figure, joints, moment);
	}
	drawPalm(figure, [x, y], 6.8, 3.8, isUp ? "above" : "below");
	let turn = isUp ? -1 : 1;
	drawFinger(
		figure,
		view === "side"
			? [
					[x - 1, y + 2],
					[x + 2, y + 4],
					[x + 6, y + 4.4],
				]
			: [
					[x + turn * 5, y],
					[x + turn * 9.6, y],
					[x + turn * 13, y + 2],
				],
		moment,
		2.1,
	);
	if (isUp) drawCuff(figure, [x, y + 1], 180);
}

/** Draws it in a moment; all of it is the head, so a giant one is a giant hand on the same floor. */
function drawHand(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let draw = {
		walk: moment.view === "side" ? drawWalkSide : drawWalkFacing,
		open: drawOpen,
		closed: drawClosed,
		flat: drawFlat,
	}[graspOf(moment)];
	return figure.head(FEET, () => draw(figure, moment));
}

/** The Crawling Hand. */
export const CRAWLING_HAND: StyleCreature = {
	head: 18,
	hint: "catacombs/crawling-hand-hidden",
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.9,
		rest: "back",
		draw: drawHand,
		palettes: coatsOf({
			a: "#c8ecf8",
			b: "#7cb0d4",
			c: "#44689c",
			d: "#a86c98",
			e: "#6c4078",
			f: "#402850",
			y: "#f0d890",
			Y: "#a8804c",
			i: "#f4fcff",
			x: "#fff0a0",
		}),
	},
};

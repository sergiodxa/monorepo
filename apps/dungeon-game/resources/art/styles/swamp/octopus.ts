/**
 * The Octopus: a round head that walks on its curling arms, with sleepy eyes that open wide as it fills with ink and a
 * spout it spits from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** The middle of its drawing, and the line of its feet. */
const MIDDLE = 26;
const FLOOR = 37;

/** Its arms: where each one reaches, how high its tip curls, and whether it goes behind the head. */
const ARMS = [
	{ across: -9, down: -4, curl: 5, isBehind: true },
	{ across: 9, down: -4, curl: 5, isBehind: true },
	{ across: -13.6, down: -2.4, curl: 8.4, isBehind: false },
	{ across: 13.6, down: -2.4, curl: 8.4, isBehind: false },
	{ across: -9.4, down: 0, curl: 4, isBehind: false },
	{ across: 9.4, down: 0, curl: 4, isBehind: false },
	{ across: -3, down: 0.6, curl: 2.4, isBehind: false },
	{ across: 3, down: 0.6, curl: 2.4, isBehind: false },
] as const;

/** The suckers on the inner face of an arm, from where it leaves the floor to where it rolls up. */
function drawSuckers(figure: Figure, line: ReadonlyArray<Point>, side: number): void {
	for (let at of [9, 12, 15]) {
		let [[x, y], [nextX, nextY]] = [line[at]!, line[at + 1]!];
		let long = Math.hypot(nextX - x, nextY - y) || 1;
		let away = -1.1 * side;
		figure.mark(
			ball(x - ((nextY - y) / long) * away, y + ((nextX - x) / long) * away, 0.9, 0.9, "y"),
		);
	}
}

/** One arm: heavy at the head, along the floor, and thin where its tip rolls up on itself. */
function drawArm(figure: Figure, [x, y]: Point, index: number, moment: Moment): void {
	let { frame, isHurt, isTired, pose, step, thrust, view } = moment;
	let { across, curl, down, isBehind } = ARMS[index]!;
	let side = Math.sign(across);
	let wave = choose((frame + index) % 2, [pose === "walk", index % 2 === 0 ? step : -step]);
	let grip = Math.max(0, -thrust);
	let spread = across * choose(1 - grip * 0.16, [isTired, 1.12], [isHurt, 0.86], [thrust > 0, 1.1]);
	let foot: Point = [MIDDLE + spread + wave, FLOOR - 1.6 + down - Math.max(0, wave) * 0.8];
	let up = isTired ? 0.4 : curl + wave + grip * 3;
	let tip: Point = [foot[0] + side * 3.6, foot[1] - up];
	let line = curve([
		[x + across * 0.5, y + 5],
		[MIDDLE + spread * 0.8, foot[1] - 3.6],
		foot,
		[foot[0] + side * 5, foot[1] - up * 0.4],
		tip,
		[tip[0] - side * 3.4, tip[1] + (isTired ? 0 : 0.8)],
		[tip[0] - side * 2, tip[1] + (isTired ? 0 : 3.2)],
	]);
	let isLong = Math.abs(across) > 12;

	let base = isLong ? 3.4 : 3;
	let radii = line.map((_, at) => 0.7 + base * (1 - at / (line.length - 1)) ** 1.5);
	figure.draw(shaped(line, radii, isBehind ? "cc" : "abc"));
	if (isLong && !isTired && view !== "up") drawSuckers(figure, line, side);
}

/** An eye with a flat pupil under a heavy lid, which goes up as it takes aim. */
function drawEye(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust }: Moment): void {
	if (isHurt) {
		figure.mark(pixels(["o.o", ".o.", "o.o"], Math.round(x - 1.5), Math.round(y - 1.5)));
		return;
	}
	figure.draw(ball(x, y, 3, 3, "x"));
	figure.mark(
		limb(
			[
				[x - 1, y + 0.4],
				[x + 1, y + 0.4],
			],
			1,
			1,
			"o",
		),
	);
	if (thrust !== 0) return;
	let lid = y + (isTired ? 1 : -1.2);
	figure.mark(
		flat(
			[
				[x - 3, y - 3],
				[x + 3, y - 3],
				[x + 3, lid],
				[x - 3, lid],
			],
			"b",
		),
	);
}

/** The spout under its eyes: a small ring at rest, which opens as a trumpet to spit. */
function drawSpout(figure: Figure, [x, y]: Point, { thrust, view }: Moment): void {
	let open = choose(1.9, [thrust > 0, 2.6 + thrust], [thrust < 0, 1.6]);
	if (view === "side") {
		let end: Point = [x + 7 + Math.max(0, thrust) * 2, y + 3.4];
		figure.draw(limb([[x + 5, y + 3], end], 1.6, open, "bc"));
		figure.mark(ball(end[0] + open * 0.5, end[1], open * 0.4, open * 0.75, "o"));
		return;
	}
	figure.draw(ball(x, y + 4.4 + open * 0.3, open, open, "bc"));
	figure.mark(ball(x, y + 4.4 + open * 0.3, open * 0.62, open * 0.62, "o"));
}

/** Its round head, with spots, that leans back as it fills. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let swell = Math.max(0, -thrust) * (isHurt ? 0 : 2.6) - Math.max(0, thrust) * 1.4;
	let lean = isSide ? -2.6 : 0;
	let top = y - 4.4 - swell * 0.7 + (isTired ? 2.4 : 0);
	let [wide, tall] = [9.4 + swell + (isTired ? 0.8 : 0), 8.6 + swell - (isTired ? 1.4 : 0)];
	figure.draw(ball(x + lean, top, wide, tall, "abc"), ball(x, y + 2, 7.8, 6, "abc"));
	let spots: ReadonlyArray<Point> =
		view === "up"
			? [
					[-4, -3],
					[3.4, -4.4],
					[0, 1],
					[5, 1.6],
					[-5.6, 2.4],
				]
			: [
					[-4.6, -3.6],
					[1, -5.4],
					[4.8, -2.6],
				];
	for (let [index, [across, down]] of spots.entries())
		figure.mark(
			ball(
				x + lean + across * (wide / 9),
				top + down * (tall / 8),
				index % 2 === 0 ? 1.7 : 1.2,
				index % 2 === 0 ? 1.4 : 1.1,
				"d",
			),
		);
	if (view === "up") return;
	if (isSide) drawSpout(figure, [x, y], moment);
	if (isSide) drawEye(figure, [x + 3.4, y - 1.4], moment);
	else for (let side of [-1, 1]) drawEye(figure, [x + side * 5, y - 1.4], moment);
}

/** Draws it in a moment. */
function drawOctopus(moment: Moment): Figure {
	let { isHurt, sink, thrust, view } = moment;
	let figure = new Figure(52, 44);
	let push = view === "side" ? thrust * 2 - (isHurt ? 2 : 0) : 0;
	let at: Point = [MIDDLE + push, 23 + sink];
	for (let index of [0, 1]) drawArm(figure, at, index, moment);
	if (view === "up") for (let index of [6, 7]) drawArm(figure, at, index, moment);
	else for (let index of [2, 3]) drawArm(figure, at, index, moment);
	figure.head([at[0], at[1] + 5], () => drawHead(figure, at, moment));
	for (let index of view === "up" ? [2, 3, 4, 5] : [4, 5, 6, 7])
		drawArm(figure, [at[0], at[1] + 1], index, moment);
	if (view === "down") figure.head([at[0], at[1] + 5], () => drawSpout(figure, at, moment));
	return figure;
}

/** The Octopus. */
export const OCTOPUS: StyleCreature = {
	head: 24,
	drawing: {
		width: 52,
		height: 44,
		feet: [MIDDLE, FLOOR],
		shadow: 1.3,
		rest: "flat",
		draw: drawOctopus,
		palettes: coatsOf({
			a: "#ff9c84",
			b: "#d85450",
			c: "#84304c",
			d: "#ffc89c",
			e: "#e88c68",
			f: "#a04c48",
			y: "#ffe4d0",
			x: "#fff0a0",
		}),
	},
};

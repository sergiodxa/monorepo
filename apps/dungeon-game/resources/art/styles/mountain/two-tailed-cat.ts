/**
 * The Two-Tailed Cat: old, cream and slate, with its back always arched. A blue flame burns at the end of each tail,
 * and both grow before it throws them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The size of its picture and the place of its feet. */
const SIZE = { width: 52, height: 50 } as const;
const FEET: Point = [26, 45];

/** How large the flames are, which is the whole warning: they swell, and are small again once thrown. */
function flameOf({ frame, isHurt, isTired, thrust }: Moment): number {
	return choose(
		3 + (frame % 2) * 0.4,
		[isHurt, 1.8],
		[isTired, 1.6],
		[thrust < 0, 3.4 - thrust * 3],
		[thrust === 1, 2.2],
		[thrust > 0, 5],
	);
}

/** A flame that stands on the end of a tail and leans with each frame. */
function drawFlame(figure: Figure, [x, y]: Point, size: number, frame: number): void {
	let lean = (frame % 2 === 0 ? 0.4 : -0.4) * size;
	let layerOf = (share: number, key: string) => [
		ball(x, y - size * 0.5, size * share, size * share, key),
		flat(
			[
				[x - size * share * 0.95, y - size * 0.6],
				[x + lean, y - size * (0.7 + share * 1.6)],
				[x + size * share * 0.95, y - size * 0.6],
			],
			key,
		),
	];
	figure.mark(...layerOf(1, "Q"), ...layerOf(0.68, "q"), ...layerOf(0.36, "w"));
}

/** A tail along some places: cream at its root, slate at its end, and the flame over it. */
function drawTail(figure: Figure, places: ReadonlyArray<Point>, moment: Moment): void {
	let line = curve(places);
	let end = line.at(-1)!;
	let last = line.length - 1;
	let radii = line.map((_, index) => 1.4 + Math.sin((index / last) ** 1.5 * Math.PI * 0.86) * 1.9);
	figure.draw(shaped(line, radii, "abc"), shaped(line.slice(-5), radii.slice(-5), "de"));
	drawFlame(figure, [end[0], end[1] - 1], flameOf(moment), moment.frame);
}

/** Which leg it is: a hind one with a round haunch, a fore one, or either as it is seen from the front. */
type Limb = "hind" | "fore" | "facing";

/** How far the thigh and the joint of a leg are out of line, and how thick it is from the body to the paw. */
const LEGS: Readonly<Record<Limb, { out: readonly [number, number]; radii: readonly number[] }>> = {
	hind: { out: [2, -2.4], radii: [4, 3.4, 1.4, 1.3] },
	fore: { out: [-0.8, 0.8], radii: [3, 2.6, 1.5, 1.3] },
	facing: { out: [0.6, 0], radii: [3, 2.8, 1.5, 1.4] },
};

/** A leg that narrows to its joint, over a wide slate paw with its toes apart. */
function drawLeg(figure: Figure, hip: Point, foot: Point, kind: Limb, tones: string): void {
	let { out, radii } = LEGS[kind];
	let side = kind === "facing" && foot[0] < FEET[0] ? -1 : 1;
	let on = (share: number, across: number): Point => [
		hip[0] + (foot[0] - hip[0]) * share + across * side,
		hip[1] + (foot[1] - 1.8 - hip[1]) * share,
	];
	figure.draw(shaped([hip, on(0.35, out[0]), on(0.7, out[1]), on(1, 0)], radii, tones));
	let [x, y] = [foot[0] + (kind === "facing" ? 0 : 1), foot[1]];
	figure.draw(
		flat(
			[
				[x - 1.8, y - 2.8],
				[x + 1.8, y - 2.8],
				[x + 3.2, y - 1.4],
				[x + 3.2, y],
				[x - 3, y],
				[x - 3, y - 1.4],
			],
			"d",
		),
	);
	figure.mark(pixels(["f.f"], Math.round(x - 1.5), Math.round(y - 1)));
}

/** An ear, slate outside and rosy inside when it is seen from the front. */
function drawEar(
	figure: Figure,
	[x, y]: Point,
	side: number,
	{ isHurt, isTired, thrust, view }: Moment,
): void {
	let laid = isHurt || isTired || thrust !== 0 ? 2.4 : 0;
	figure.draw(
		flat(
			[
				[x + side * 0.6, y - 3],
				[x + side * (6.4 + laid), y - 11.4 + laid * 1.7],
				[x + side * 6.2, y - 0.6],
			],
			side < 0 ? "d" : "e",
		),
	);
	if (view === "down")
		figure.mark(
			flat(
				[
					[x + side * 2.6, y - 4],
					[x + side * (5.8 + laid * 0.8), y - 8.6 + laid * 1.4],
					[x + side * 5.4, y - 2],
				],
				"p",
			),
		);
}

/** The face: a slate mask over cream, whiskers, and a mouth that hisses when it means to strike. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, thrust, view } = moment;
	let isSide = view === "side";
	for (let side of [1, -1])
		drawEar(figure, [x + (isSide ? side * -0.6 - 1 : 0), y], isSide ? side * 0.8 : side, moment);
	figure.draw(ball(x, y, 6.4, 5.4, "abc"));
	if (view === "up") {
		figure.mark(
			ball(x, y - 2, 3.6, 3, "d"),
			limb(
				[
					[x, y - 5],
					[x, y + 2],
				],
				0.7,
				0.6,
				"e",
			),
		);
		return;
	}
	let front = isSide ? 3 : 0;
	figure.mark(ball(x + front * 0.4 - 0.6, y - 4, 2.6, 2.2, "d"));
	figure.draw(ball(x + front, y + 2.8, isSide ? 3.6 : 3.8, 2.4, "wa"));
	drawEyes(figure, [x + front * 0.7, y - 1], moment, ["xo", "xo"], isSide ? 0 : 1.6);
	figure.mark(pixels(["pp"], Math.round(x - 1 + front * 1.7), Math.round(y + 1)));
	let isHissing = thrust !== 0 && !isHurt;
	figure.mark(
		pixels(
			isHissing ? ["wrrw", ".rr."] : ["o..o", ".oo."],
			Math.round(x - 2 + front * 1.4),
			Math.round(y + 3),
		),
	);
	for (let side of isSide ? [1] : [-1, 1])
		figure.mark(
			limb(
				[
					[x + side * (5 + front * 0.4), y + 2],
					[x + side * (7.6 + front * 0.2), y + 0.6],
				],
				0.5,
				0.5,
				"w",
			),
		);
}

/** The cat from the side. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let [strike, crouch] = [Math.max(0, thrust), isHurt ? 0 : Math.max(0, -thrust)];
	let floor = FEET[1];
	let back = FEET[1] - 17 + sink + (isTired ? 3 : 0) - crouch * 1.4;
	let root: Point = [15, back + 5];
	let sway = moment.frame % 2 === 0 ? 0 : 1;
	let droop = isTired ? 9 : 0;
	drawTail(
		figure,
		[
			root,
			[9 - crouch, back + 1],
			[9 + strike * 5, back - 6 + droop * 0.6],
			[15 + strike * 13 + sway, back - 11 + droop - strike * 2],
		],
		moment,
	);
	drawLeg(figure, [19, back + 7], [18 - step * 2, floor - 1], "hind", "bc");
	drawLeg(figure, [31, back + 6], [32 + step * 2 + strike * 2, floor - 1], "fore", "bc");
	drawTail(
		figure,
		[
			root,
			[7 - crouch, back + 4],
			[2 + strike * 7, back - 2 + droop * 0.4],
			[4 + strike * 15 - sway, back - 8 + droop + strike * 1],
		],
		moment,
	);
	let spine = curve([
		[16, back + 7],
		[18, back + 1],
		[24, back - 1 - crouch],
		[31, back + 3],
		[33, back + 6],
	]);
	figure.draw(limb(spine, 5, 4.4, "abc"), ball(17, back + 6, 5, 5, "abc"));
	figure.mark(
		limb(spine.slice(4, 11), 2.4, 1.6, "d"),
		limb(
			[
				[17, back + 3],
				[15.6, back + 7],
			],
			1,
			0.6,
			"d",
		),
	);
	drawLeg(figure, [16, back + 9], [14 + step * 2, floor], "hind", "abc");
	drawLeg(figure, [30, back + 9], [30 - step * 2 + strike * 3, floor - strike], "fore", "abc");
	let head: Point = [
		36 + strike * 2 - crouch - (isHurt ? 2 : 0),
		back + 2 + (isTired ? 3 : 0) + crouch * 2,
	];
	figure.head([head[0] - 4, head[1] + 4], () => drawHead(figure, head, moment));
}

/** The two tails from the front or from behind, open like the arms of a letter V. */
function drawTails(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, isTired, thrust, view } = moment;
	let strike = Math.max(0, thrust);
	let sway = frame % 2 === 0 ? 0 : 0.8;
	for (let side of [-1, 1])
		drawTail(
			figure,
			[
				[x + side * 1.6, y],
				[x + side * (view === "up" ? 5 : 9), y - (view === "up" ? 7 : 1)],
				[x + side * (13 - strike * 2), y - 9 + (isTired ? 5 : 0)],
				[x + side * (10 - strike * 6 + sway), y - 16 + (isTired ? 11 : 0) + strike * 2],
			],
			moment,
		);
}

/** The cat from the front, its back standing up behind its head. */
function drawDown(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust } = moment;
	let x = FEET[0];
	let floor = FEET[1];
	let back = FEET[1] - 17 + sink + (isTired ? 3 : 0) - Math.max(0, -thrust) * 1.4;
	drawTails(figure, [x, back + 2], moment);
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 5, back + 9], [x + side * 6.4, floor - 1.6], "facing", "bc");
	figure.draw(ball(x, back + 3, 7.4, 9, "abc"));
	figure.mark(ball(x, back - 5, 1.4, 1.6, "d"));
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 3, back + 10],
			[x + side * 3.4, floor + 0.6 - Math.max(0, step * side) * 2],
			"facing",
			"abc",
		);
	let head: Point = [x, back + 6.4 + (isTired ? 2 : 0) + Math.max(0, thrust)];
	figure.head([x, head[1] + 5], () => drawHead(figure, head, moment));
}

/** The cat from behind, its tails before everything. */
function drawUp(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust } = moment;
	let x = FEET[0];
	let floor = FEET[1];
	let back = FEET[1] - 17 + sink + (isTired ? 3 : 0) - Math.max(0, -thrust) * 1.4;
	let head: Point = [x, back - 0.6 + (isTired ? 2 : 0) - Math.max(0, thrust)];
	figure.head([x, head[1] + 5], () => drawHead(figure, head, moment));
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 4, back + 9], [x + side * 5, floor - 2], "facing", "bc");
	figure.draw(ball(x, back + 8, 7.4, 7, "abc"));
	figure.mark(ball(x, back + 4.4, 3, 3, "d"));
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 5, back + 12],
			[x + side * 5.4, floor + 0.6 - Math.max(0, step * side) * 2],
			"facing",
			"abc",
		);
	drawTails(figure, [x, back + 10], moment);
}

/** The cat on its side, its tails along the floor and the flames nearly out. */
function drawFallen(figure: Figure, moment: Moment): void {
	let floor = FEET[1];
	drawTail(
		figure,
		[
			[17, floor - 5],
			[10, floor - 9],
			[4, floor - 8],
			[1, floor - 11],
		],
		moment,
	);
	drawTail(
		figure,
		[
			[17, floor - 4],
			[10, floor - 2],
			[5, floor - 2],
			[1, floor - 3],
		],
		moment,
	);
	for (let [hip, foot] of [
		[19, 16],
		[22, 23],
		[30, 31],
		[32, 37],
	] as const)
		drawLeg(figure, [hip, floor - 4], [foot, floor + 1], "fore", "bc");
	figure.draw(ball(20, floor - 6, 6.4, 5, "abc"), ball(28, floor - 6, 7, 4.6, "abc"));
	figure.mark(ball(24, floor - 9, 5, 1.8, "d"));
	let head: Point = [37, floor - 6];
	figure.head([33, floor - 5], () => drawHead(figure, head, { ...moment, thrust: 0 }));
}

/** Draws it in a moment. */
function drawCat(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	let isDown = moment.pose === "fall" && moment.frame === 1;
	let draw = isDown ? drawFallen : { down: drawDown, side: drawSide, up: drawUp }[moment.view];
	draw(figure, moment);
	return figure;
}

/** The Two-Tailed Cat. */
export const TWO_TAILED_CAT: StyleCreature = {
	head: 24,
	drawing: {
		...SIZE,
		feet: FEET,
		shadow: 1,
		rest: null,
		draw: drawCat,
		palettes: coatsOf({
			a: "#fff0d4",
			b: "#e4c8a0",
			c: "#a88468",
			d: "#7484a0",
			e: "#4c5874",
			f: "#343c54",
			p: "#f0a0a0",
			r: "#a83048",
			q: "#80e8ff",
			Q: "#2c80e8",
			x: "#70e060",
		}),
	},
};
